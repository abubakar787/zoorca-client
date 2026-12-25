"use client";
import { useParams } from "next/navigation";
import Link from "next/link";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { useRef, useState, type ReactNode } from "react";
import { AccountGuard } from "@/components/account/account-guard";
import { FormError } from "@/components/account/fields";
import { Button } from "@/components/ui/button";
import { container, secondaryLink } from "@/components/shared/styles";
import type { Profile } from "@/lib/auth-model";
import type { Order } from "@/lib/commerce-model";
import { isListingId } from "@/lib/cart-model";
import { getOrder } from "@/services/commerce";
import { getSellerSales, shipOrder } from "@/services/payment";
import { panel, Pagination, Price, ProductThumb } from "./commerce-ui";

function SellerGuard({ title, path, children }: { title: string; path: string; children: (profile: Profile) => ReactNode }) {
  return <main className={`${container} min-h-[55vh] py-8 sm:py-12`}><div className="mb-6">
    <Link href="/account" className="text-sm font-semibold text-primary hover:underline">← My account</Link>
    <h1 className="mt-3 font-heading text-3xl font-bold text-brand-plum">{title}</h1>
  </div><AccountGuard path={path}>{profile => profile.role === "seller" && profile.sellerStatus === "approved" && !profile.sellerSuspended && !profile.isBanned
    ? children(profile)
    : <section className={panel}><h2 className="font-semibold">Approved sellers only</h2><p className="mt-2 text-sm text-muted-foreground">Seller sales are available after admin approval. Your account cannot access this page.</p><Link href="/account" className={`${secondaryLink} mt-4`}>Return to account</Link></section>}</AccountGuard></main>;
}
function SalesStatus({ order }: { order: Order }) {
  return <div className="flex flex-wrap gap-2 text-xs"><span className="rounded-full bg-accent px-3 py-1 font-semibold capitalize text-primary">{order.status}</span><span className="rounded-full border px-3 py-1 capitalize">Payment: {order.paymentStatus}</span>{order.refundPending && <span className="rounded-full border px-3 py-1">Refund pending</span>}</div>;
}
export function SalesList({ userId }: { userId: string }) {
  const [page, setPage] = useState(1);
  const query = useQuery({ queryKey: ["private", "seller-sales", userId, "list", page], queryFn: ({ signal }) => getSellerSales(page, signal), retry: false, staleTime: 0 });
  if (query.isPending) return <section className={panel} role="status">Loading sales…</section>;
  if (query.isError) return <section className={panel}>Could not load sales. <Button variant="outline" onClick={() => query.refetch()}>Retry</Button></section>;
  if (!query.data.meta.total) return <section className={panel}>No sales yet. Your received orders will appear here.</section>;
  return <div><p className="mb-4 text-sm text-muted-foreground">{query.data.meta.total} received orders</p><div className="space-y-3">{query.data.data.map(order => <article key={order.id} className="flex flex-wrap items-center gap-4 rounded-2xl border bg-card p-4">
    <ProductThumb title={order.listingSnapshot.title} image={order.listingSnapshot.images[0]} /><div className="min-w-[140px] flex-1 space-y-2"><p className="text-xs text-muted-foreground">{order.orderNumber}</p><h2 className="font-semibold">{order.listingSnapshot.title}</h2>{order.buyerName && <p className="text-xs text-muted-foreground">Buyer: {order.buyerName}</p>}<SalesStatus order={order} /></div>
    <Price amount={order.amount} /><Link href={"/dashboard/seller/sales/" + order.id} className={secondaryLink}>View sale</Link>
  </article>)}</div><Pagination page={page} totalPages={query.data.meta.totalPages} onChange={setPage} /></div>;
}
export function SaleDetail({ id, userId }: { id: string; userId: string }) {
  const client = useQueryClient();
  const key = ["private", "seller-sales", userId, "detail", id] as const;
  const query = useQuery({ queryKey: key, queryFn: ({ signal }) => getOrder(id, signal), retry: false, staleTime: 0 });
  const [confirming, setConfirming] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const lock = useRef(false);
  async function ship() {
    const current = query.data;
    if (lock.current || !confirming || !current || current.sellerId !== userId || current.status !== "confirmed" ||
        current.paymentStatus !== "paid" || current.refundPending) return;
    lock.current = true; setBusy(true); setError("");
    try {
      client.setQueryData(key, await shipOrder(id)); setConfirming(false);
      void client.invalidateQueries({ queryKey: ["private", "seller-sales", userId, "list"] });
      void client.invalidateQueries({ queryKey: ["private", "seller-analytics", userId] });
    } catch { setError("Shipment could not be confirmed. Refresh the sale status before retrying."); }
    finally { lock.current = false; setBusy(false); }
  }
  if (query.isPending) return <section className={panel} role="status">Loading sale…</section>;
  if (query.isError) return <section className={panel}>Sale unavailable. <Button variant="outline" onClick={() => query.refetch()}>Retry</Button></section>;
  const order = query.data;
  if (order.sellerId !== userId) return <section className={panel}>This order is not your sale.</section>;
  return <section className={`${panel} space-y-5`}>
    <Link href="/dashboard/seller/sales" className="text-sm font-semibold text-primary hover:underline">← My sales</Link>
    <div className="flex flex-wrap items-center gap-4"><ProductThumb title={order.listingSnapshot.title} image={order.listingSnapshot.images[0]} /><div className="flex-1 space-y-2"><h2 className="font-heading text-2xl font-bold">{order.orderNumber}</h2><p>{order.listingSnapshot.title}</p><Price amount={order.amount} /><SalesStatus order={order} /></div><Button variant="outline" onClick={() => query.refetch()} disabled={query.isFetching || busy}>Refresh</Button></div>
    {order.shippingAddress && order.paymentStatus === "paid" && <div className="border-t pt-4 text-sm"><h3 className="font-semibold">Delivery information</h3><p className="mt-2">{order.shippingAddress.name} · {order.shippingAddress.phone}</p><p>{[order.shippingAddress.addressLine, order.shippingAddress.upazila, order.shippingAddress.district, order.shippingAddress.postalCode].filter(Boolean).join(", ")}</p></div>}
    {order.status === "confirmed" && order.paymentStatus === "paid" && !order.refundPending && (!confirming ? <Button onClick={() => setConfirming(true)}>Mark as shipped</Button> : <div className="space-y-3 rounded-lg border p-4"><p className="text-sm">Confirm only after dispatching this order. The buyer confirms delivery separately.</p><div className="flex flex-wrap gap-2"><Button onClick={ship} disabled={busy}>{busy ? "Updating…" : "Confirm shipment"}</Button><Button variant="outline" onClick={() => setConfirming(false)} disabled={busy}>Back</Button></div></div>)}
    {order.statusHistory?.length ? <div className="border-t pt-4"><h3 className="font-semibold">Order timeline</h3><ol className="mt-3 space-y-3 border-l border-primary/30 pl-4">{order.statusHistory.map((entry,i)=><li key={entry.status+":"+entry.at+":"+i}><p className="capitalize font-medium">{entry.status}</p><p className="text-xs text-muted-foreground">{new Date(entry.at).toLocaleString("en-BD",{timeZone:"Asia/Dhaka"})}</p></li>)}</ol></div>:null}
    <FormError message={error} />
  </section>;
}
export function SellerSalesPage() { return <SellerGuard title="My sales" path="/dashboard/seller/sales">{profile => <SalesList key={profile.id} userId={profile.id} />}</SellerGuard>; }
export function SellerSaleDetailPage() {
  const { id } = useParams<{ id: string }>();
  if (!isListingId(id)) return <main className={`${container} py-12`}>Invalid sale. <Link href="/dashboard/seller/sales" className={secondaryLink}>My sales</Link></main>;
  return <SellerGuard title="Sale details" path={"/dashboard/seller/sales/" + id}>{profile => <SaleDetail key={profile.id + ":" + id} id={id} userId={profile.id} />}</SellerGuard>;
}
