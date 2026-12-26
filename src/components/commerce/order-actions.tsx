"use client";
import { useRef, useState, type FormEvent } from "react";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { Button } from "@/components/ui/button";
import { FormError, fieldClass } from "@/components/account/fields";
import { canReview, receiptText, reviewInputSchema } from "@/lib/payment-model";
import { confirmDelivery, createReview, getOrderReview, getReceipt } from "@/services/payment";
import type { Order } from "@/lib/commerce-model";
import { panel } from "./commerce-ui";

export function OrderActions({ order, userId, onOrderChange }: { order: Order; userId: string; onOrderChange: (order: Order) => void }) {
  const [busy, setBusy] = useState<"receipt" | "deliver" | null>(null);
  const [confirming, setConfirming] = useState(false);
  const [error, setError] = useState("");
  const lock = useRef(false);
  async function receipt() {
    if (lock.current || order.paymentStatus !== "paid") return;
    lock.current = true; setBusy("receipt"); setError("");
    try {
      const r = await getReceipt(order.id);
      const url = URL.createObjectURL(new Blob([receiptText(r)], { type: "text/plain;charset=utf-8" }));
      const link = document.createElement("a");
      link.href = url; link.download = "zoorca-demo-receipt-" + order.id + ".txt";
      document.body.append(link); link.click(); link.remove();
      window.setTimeout(() => URL.revokeObjectURL(url), 2000);
    } catch { setError("Receipt is not available. Only verified paid orders have a receipt."); }
    finally { lock.current = false; setBusy(null); }
  }
  async function delivered() {
    if (lock.current || !confirming || order.status !== "shipped" || order.paymentStatus !== "paid" || order.refundPending) return;
    lock.current = true; setBusy("deliver"); setError("");
    try { onOrderChange(await confirmDelivery(order.id)); setConfirming(false); }
    catch { setError("Could not confirm receipt. Refresh your order and try again."); }
    finally { lock.current = false; setBusy(null); }
  }
  if (order.paymentStatus !== "paid") return null;
  return <section className={`${panel} space-y-4`}><h2 className="font-heading text-xl font-bold">After purchase</h2>
    <Button variant="outline" className="w-full" onClick={receipt} disabled={!!busy}>{busy === "receipt" ? "Preparing receipt…" : "Download test receipt"}</Button>
    {order.status === "shipped" && !order.refundPending && (!confirming ? <Button className="w-full" disabled={!!busy} onClick={() => setConfirming(true)}>Mark as delivered</Button> : <div className="space-y-2 rounded-lg border p-3 text-sm"><p>Confirm only after receiving this item.</p><div className="flex flex-wrap gap-2"><Button disabled={!!busy} onClick={delivered}>{busy === "deliver" ? "Confirming…" : "Confirm receipt"}</Button><Button variant="outline" disabled={!!busy} onClick={() => setConfirming(false)}>Back</Button></div></div>)}
    {canReview(order) && <ReviewForm key={userId + ":" + order.id} orderId={order.id} userId={userId} />}
    <FormError message={error} />
  </section>;
}
function ReviewForm({ orderId, userId }: { orderId: string; userId: string }) {
  const client = useQueryClient();
  const key = ["private", "reviews", userId, "order", orderId] as const;
  const q = useQuery({ queryKey: key, queryFn: ({ signal }) => getOrderReview(orderId, signal), retry: false, staleTime: 0 });
  const [rating, setRating] = useState(5);
  const [comment, setComment] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const lock = useRef(false);
  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (lock.current || !q.data?.eligible || q.data.review) return;
    const valid = reviewInputSchema.safeParse({ orderId, rating, comment });
    if (!valid.success) { setError("Choose a rating and enter a plain-text review of 3–1000 characters."); return; }
    lock.current = true; setBusy(true); setError("");
    try {
      const review = await createReview(orderId, rating, comment);
      client.setQueryData(key, { eligible: false, review });
      void client.invalidateQueries({ queryKey: ["private", "reviews", userId, "list"] });
      void client.invalidateQueries({ queryKey: ["public", "reviews"] });
      void client.invalidateQueries({ queryKey: ["public", "community-reviews"] });
      void client.invalidateQueries({ queryKey: ["private", "buyer-analytics", userId] });
    } catch { setError("Review submission could not be confirmed. Check your saved review before retrying."); await q.refetch(); }
    finally { lock.current = false; setBusy(false); }
  }
  if (q.isPending) return <p role="status" className="text-sm">Checking review eligibility…</p>;
  if (q.isError) return <p className="text-sm">Could not load review. <Button variant="outline" onClick={() => q.refetch()}>Retry</Button></p>;
  if (q.data.review) return <div className="rounded-xl border p-3 text-sm"><p className="font-semibold">{q.data.review.isRemoved ? "Review moderated" : "Your review"}</p><p className="mt-1 text-primary" aria-label={q.data.review.rating + " out of five stars"}>{"★".repeat(q.data.review.rating)}{"☆".repeat(5 - q.data.review.rating)}</p><p className="mt-1 break-words">{q.data.review.comment}</p></div>;
  if (!q.data.eligible) return <p className="text-sm text-muted-foreground">This order is not eligible for a review.</p>;
  return <form className="space-y-3 border-t pt-4" onSubmit={submit}>
    <h3 className="font-semibold">Leave a review</h3><p className="text-xs text-muted-foreground">Your review may appear publicly as a verified buyer. Do not include phone numbers, addresses or payment details.</p>
    <fieldset disabled={busy}><legend className="text-sm">Your rating</legend><div className="mt-1 flex flex-wrap gap-1">{[1,2,3,4,5].map(value => <button key={value} type="button" aria-label={value + " stars"} aria-pressed={rating === value} onClick={() => setRating(value)} className={`rounded-md px-2 text-2xl ${value <= rating ? "text-primary" : "text-muted-foreground"}`}>{value <= rating ? "★" : "☆"}</button>)}</div></fieldset>
    <label className={fieldClass}>Your experience<textarea required minLength={3} maxLength={1000} rows={4} value={comment} onChange={e => setComment(e.target.value)} disabled={busy} className="block w-full rounded-lg border bg-background p-3" /></label>
    <FormError message={error} /><Button type="submit" className="w-full" disabled={busy}>{busy ? "Submitting…" : "Submit review"}</Button>
  </form>;
}
