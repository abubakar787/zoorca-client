"use client";
import Link from "next/link";
import { useCallback, useEffect, useRef, useState } from "react";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { CreditCard, ShieldCheck } from "lucide-react";
import { Button } from "@/components/ui/button";
import { FormError } from "@/components/account/fields";
import { secondaryLink } from "@/components/shared/styles";
import type { Order } from "@/lib/commerce-model";
import { canStartPayment, providerLabel, sandboxPayments, type Provider } from "@/lib/payment-model";
import { getPaymentStatus, initiatePayment, reconcilePayment } from "@/services/payment";
import { cancelOrder } from "@/services/commerce";
import { panel, Price } from "./commerce-ui";

export function PaymentPanel({ order, userId, resultPage, refreshOrder, historyPath = "/payments" }: { order: Order; userId: string; resultPage: boolean; refreshOrder: () => Promise<unknown>; historyPath?: string }) {
  const client = useQueryClient();
  const key = ["private", "payments", userId, "order", order.id] as const;
  const query = useQuery({ queryKey: key, queryFn: ({ signal }) => getPaymentStatus(order.id, signal), staleTime: 0, retry: false });
  const payment = query.data;
  const [method, setMethod] = useState<Provider>("sslcommerz");
  const [consent, setConsent] = useState(false);
  const [confirmCancel, setConfirmCancel] = useState(false);
  const [busy, setBusy] = useState<"start" | "verify" | "cancel" | null>(null);
  const [message, setMessage] = useState("");
  const [error, setError] = useState("");
  const lock = useRef(false);
  const verifiedReturn = useRef(false);

  const refresh = useCallback(async () => {
    await Promise.all([query.refetch(), refreshOrder()]);
    void client.invalidateQueries({ queryKey: ["private", "orders", userId, "list"] });
    void client.invalidateQueries({ queryKey: ["private", "payments", userId, "list"] });
    void client.invalidateQueries({ queryKey: ["private", "buyer-analytics", userId] });
    void client.invalidateQueries({ queryKey: ["public"] });
  }, [query.refetch, refreshOrder, client, userId]);

  const verify = useCallback(async () => {
    if (lock.current || !payment) return;
    lock.current = true; setBusy("verify"); setError(""); setMessage("");
    try {
      const result = await reconcilePayment(order.id);
      setMessage(result.data.status === "review_required" || result.data.requiresReview
        ? "Payment needs review. Do not make another payment." : "Provider status checked. See the order and payment status below.");
    } catch { setError("Payment could not be verified yet. Check again later; do not pay a second time."); }
    finally { await refresh(); lock.current = false; setBusy(null); }
  }, [payment, order.id, refresh]);
  // On a provider return, verify once against the authenticated server.
  // The URL itself is never evidence of success, failure or cancellation.
  useEffect(() => {
    if (!resultPage || verifiedReturn.current || !query.isSuccess || !payment || order.paymentStatus !== "pending" ||
      !["creating", "pending", "review_required"].includes(payment.status)) return;
    verifiedReturn.current = true;
    void Promise.resolve().then(verify);
  }, [resultPage, query.isSuccess, payment, order.paymentStatus, verify]);

  async function start() {
    if (lock.current || !query.isSuccess || !consent || !canStartPayment(order, payment ?? null)) return;
    lock.current = true; setBusy("start"); setError(""); setMessage("");
    const selected = payment?.provider ?? method;
    try {
      const result = await initiatePayment(order.id, selected);
      if (result.checkoutUrl && result.data.status === "pending" && !result.data.requiresReview) {
        // Only the allowlisted gateway URL returned by the authenticated API.
        // No card, PIN, OTP, amount, or gateway credentials are collected here.
        window.location.assign(result.checkoutUrl);
        return;
      }
      setMessage("No new checkout was opened. Check the verified status before attempting any further payment.");
    } catch { setError("Checkout could not be confirmed. Refresh payment status before trying again. Do not create another order."); }
    finally { await refresh(); lock.current = false; setBusy(null); }
  }
  async function cancel() {
    if (lock.current || !query.isSuccess || !confirmCancel || order.status !== "pending" ||
      !["pending", "failed"].includes(order.paymentStatus) || order.refundPending ||
      (payment && payment.provider !== "stripe")) return;
    lock.current = true; setBusy("cancel"); setError(""); setMessage("");
    try {
      if (payment) {
        const result = await reconcilePayment(order.id, "cancel");
        setMessage(result.data.status === "expired" ? "Provider expiry verified." : "Provider checked. Cancellation is not confirmed unless the order status changes.");
      } else {
        await cancelOrder(order.id);
        setMessage("Cancellation request completed.");
      }
      setConfirmCancel(false);
    } catch { setError("Cancellation could not be confirmed. Your reservation remains protected until the backend verifies it."); }
    finally { await refresh(); lock.current = false; setBusy(null); }
  }
  const mayStart = query.isSuccess && canStartPayment(order, payment ?? null);
  const mayCancel = query.isSuccess && order.status === "pending" && ["pending", "failed"].includes(order.paymentStatus) &&
    !order.refundPending && (!payment || (payment.provider === "stripe" && ["pending", "creating"].includes(payment.status) && !payment.requiresReview));
  return <section className={`${panel} space-y-4`}>
    <div className="flex items-center gap-2"><ShieldCheck className="size-5 text-primary" /><h2 className="font-heading text-xl font-bold">Payment</h2></div>
    <div className="flex justify-between border-b pb-3"><span className="text-sm">Order amount</span><Price amount={order.amount} /></div>
    <div className="rounded-xl bg-accent/60 p-3 text-sm"><p className="font-semibold capitalize">Backend status: {order.paymentStatus}</p>
      {order.paymentStatus === "paid" ? <p className="mt-1 text-muted-foreground">Payment verified by the server.</p> : <p className="mt-1 text-muted-foreground">A gateway return alone does not confirm payment.</p>}
    </div>
    {query.isPending && <p role="status" className="text-sm">Checking payment attempt…</p>}
    {query.isError && <div className="space-y-2 text-sm"><p>Payment status is unavailable. Check the updated backend before initiating any payment.</p><Button variant="outline" onClick={() => query.refetch()} disabled={query.isFetching}>Retry status</Button></div>}
    {payment && <div className="space-y-1 border-b pb-3 text-sm"><p><strong>{providerLabel(payment.provider)}</strong> · <span className="capitalize">{payment.status.replace(/_/g, " ")}</span></p><p className="break-all text-xs text-muted-foreground">{payment.transactionId}</p>
      {payment.requiresReview && <p className="font-semibold">Manual review required. Do not pay again.</p>}
      {payment.refundStatus && <p>Refund: {payment.refundStatus.replace(/_/g, " ")}</p>}
    </div>}
    {order.status === "pending" && order.paymentStatus === "pending" && !sandboxPayments && <p className="text-sm">Sandbox payment initiation is disabled in this environment.</p>}
    {mayStart && <>
      {!payment && <fieldset className="space-y-2" disabled={!!busy || query.isFetching}><legend className="mb-1 text-sm font-semibold">Choose a sandbox gateway</legend>
        <label className={`flex cursor-pointer items-start gap-3 rounded-xl border p-3 ${method === "sslcommerz" ? "border-primary bg-accent/40" : ""}`}><input type="radio" name="provider" checked={method === "sslcommerz"} onChange={() => setMethod("sslcommerz")} className="mt-1 accent-primary" /><span><strong>SSLCOMMERZ</strong><span className="block text-xs text-muted-foreground">bKash, Nagad, cards — as offered by the sandbox</span></span></label>
        <label className={`flex cursor-pointer items-start gap-3 rounded-xl border p-3 ${method === "stripe" ? "border-primary bg-accent/40" : ""}`}><input type="radio" name="provider" checked={method === "stripe"} onChange={() => setMethod("stripe")} className="mt-1 accent-primary" /><span><strong>Stripe</strong><span className="block text-xs text-muted-foreground">Hosted test-card checkout</span></span></label>
      </fieldset>}
      <label className="flex items-start gap-2 rounded-lg border p-3 text-xs"><input type="checkbox" checked={consent} onChange={e => setConsent(e.target.checked)} className="mt-0.5 size-4 accent-primary" disabled={!!busy} />Use only sandbox test details. Never enter a real card, mobile PIN or real OTP.</label>
      <Button className="min-h-11 w-full gap-2" disabled={!consent || !!busy || query.isFetching} onClick={start}><CreditCard className="size-4" />{busy === "start" ? "Opening checkout…" : payment ? "Resume Stripe checkout" : "Pay now (sandbox)"}</Button>
    </>}
    {payment && ["creating", "pending", "review_required"].includes(payment.status) && <Button className="w-full" variant="outline" disabled={!!busy || query.isFetching} onClick={verify}>{busy === "verify" ? "Verifying provider…" : "Verify payment status"}</Button>}
    {payment?.provider === "sslcommerz" && payment.status !== "paid" && payment.status !== "refunded" && <p className="text-xs text-muted-foreground">An existing SSL session is not reopened or replaced. Complete the original gateway session or verify status. Unconfirmed attempts may require admin review.</p>}
    {mayCancel && (!confirmCancel ? <Button className="w-full" variant="ghost" disabled={!!busy} onClick={() => setConfirmCancel(true)}>Cancel unpaid order</Button> : <div className="space-y-2 rounded-lg border p-3 text-sm"><p>Cancel this unpaid order? An active Stripe session is checked before release.</p><div className="flex flex-wrap gap-2"><Button disabled={!!busy} onClick={cancel}>{busy === "cancel" ? "Checking…" : "Confirm cancellation"}</Button><Button variant="outline" onClick={() => setConfirmCancel(false)} disabled={!!busy}>Keep order</Button></div></div>)}
    {message && <p role="status" className="rounded-lg border p-3 text-sm">{message}</p>}
    <FormError message={error} />
    <Link href={historyPath} className={`${secondaryLink} w-full`}>Payment history</Link>
  </section>;
}
