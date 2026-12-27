"use client";
import Link from "next/link";
import { useParams } from "next/navigation";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { useCallback, useState } from "react";
import { Button } from "@/components/ui/button";
import { container, secondaryLink } from "@/components/shared/styles";
import { getOrders, getOrder } from "@/services/commerce";
import { PaymentPanel } from "./payment-panel";
import { PaymentCelebration } from "./payment-celebration";
import { paymentResultState } from "@/lib/payment-result-state";
import { OrderActions } from "./order-actions";
import { isListingId } from "@/lib/cart-model";
import type { Order } from "@/lib/commerce-model";
import { EmptyCommerce, panel, Pagination, Price, ProductThumb, ProtectedCommerce } from "./commerce-ui";

const date = (value: string) => {
  const parsed = new Date(value);
  return Number.isNaN(parsed.getTime()) ? "Unavailable" : new Intl.DateTimeFormat("en-BD", { dateStyle: "medium", timeStyle: "short", timeZone: "Asia/Dhaka" }).format(parsed);
};
function Status({ order }: { order: Order }) {
  return <div className="flex flex-wrap gap-2 text-xs"><span className="rounded-full bg-accent px-3 py-1 font-semibold capitalize text-primary">{order.status}</span><span className="rounded-full border px-3 py-1 capitalize">Payment: {order.paymentStatus}</span>{order.reservationExpired && <span className="rounded-full border px-3 py-1">Reservation expired</span>}</div>;
}
export function OrdersContent({ userId, basePath = "/orders" }: { userId: string; basePath?: string }) {
  const [page, setPage] = useState(1);
  const q = useQuery({ queryKey: ["private", "orders", userId, "list", page], queryFn: ({ signal }) => getOrders(page, signal), retry: false, staleTime: 0 });
  if (q.isPending) return <div className={panel} role="status">Loading your orders…</div>;
  if (q.isError) return <div className={panel}>Could not load orders. <Button variant="outline" onClick={() => q.refetch()}>Retry</Button></div>;
  if (!q.data.meta.total) return <EmptyCommerce title="No orders yet" description="Your reservations and orders will appear here." />;
  return <><div className="mb-4 flex items-center justify-between text-sm"><span>{q.data.meta.total} orders</span><Button variant="outline" onClick={() => q.refetch()} disabled={q.isFetching}>Refresh</Button></div><div className="space-y-3">{q.data.data.map(order => <article className="flex flex-wrap items-center gap-4 rounded-2xl border bg-card p-4" key={order.id}>
    <ProductThumb title={order.listingSnapshot.title} image={order.listingSnapshot.images[0]} /><div className="min-w-[140px] flex-1 space-y-2"><p className="text-xs text-muted-foreground">{order.orderNumber} · {date(order.createdAt)}</p><h2 className="font-semibold">{order.listingSnapshot.title}</h2><Status order={order} /></div>
    <div className="flex flex-wrap items-center gap-3"><Price amount={order.amount} /><Link href={basePath + "/" + order.id} className={secondaryLink}>View order</Link></div>
  </article>)}</div><Pagination page={page} totalPages={q.data.meta.totalPages} onChange={setPage} /></>;
}
export function OrdersPage() { return <ProtectedCommerce title="My orders" path="/orders">{profile => <OrdersContent key={profile.id} userId={profile.id} />}</ProtectedCommerce>; }

export function OrderContent({ id, userId, resultPage, basePath = "/orders" }: { id: string; userId: string; resultPage: boolean; basePath?: string }) {
  const client = useQueryClient();
  const key = ["private", "orders", userId, "detail", id] as const;
  const q = useQuery({ queryKey: key, queryFn: ({ signal }) => getOrder(id, signal), retry: false, staleTime: 0 });
  const refreshOrder = useCallback(() => q.refetch(), [q.refetch]);
  function onOrderChange(order: Order) {
    client.setQueryData(key, order);
    void client.invalidateQueries({ queryKey: ["private", "orders", userId, "list"] });
    void client.invalidateQueries({ queryKey: ["private", "buyer-analytics", userId] });
  }
  if (q.isPending) return <div className={panel} role="status">Loading order…</div>;
  if (q.isError) return <div className={panel}>Order unavailable or access denied. <Button variant="outline" onClick={() => q.refetch()}>Retry</Button></div>;
  const order = q.data;
  // The backend also checks actor ownership; do not render another buyer's data.
  if (order.buyerId !== userId) return <div className={panel}>This is not your purchase.</div>;
  const result = paymentResultState(order);
  const headings = {
    "refund-pending": "Refund pending verification",
    refunded: "Payment refunded",
    cancelled: "Order cancelled",
    failed: "Payment unsuccessful",
    checking: "Checking payment result",
  };
  return <div className="space-y-5">
    {resultPage && (result === "success"
      ? <PaymentCelebration order={order} basePath={basePath} />
      : <div className="rounded-2xl border border-primary/20 bg-accent/50 p-5" role="status">
          <h2 className="font-heading text-2xl font-bold text-primary">{headings[result]}</h2>
          <p className="mt-1 text-sm text-muted-foreground">Only the backend's verified status determines the outcome. Check the order timeline and payment status before starting another payment.</p>
        </div>
    )}
    <div className="flex flex-wrap gap-3"><Link href={basePath} className="text-sm font-semibold text-primary hover:underline">← All orders</Link>{resultPage && result !== "success" && <Link href={basePath + "/" + order.id} className="text-sm font-semibold text-primary hover:underline">View order details</Link>}</div>
    <div className="grid gap-5 xl:grid-cols-[minmax(0,1fr)_minmax(280px,380px)]">
      <div className="space-y-5"><section className={`${panel} space-y-5`}>
        <div className="flex flex-wrap items-center justify-between gap-3"><div><h2 className="font-heading text-2xl font-bold">{order.orderNumber}</h2><p className="text-sm text-muted-foreground">{date(order.createdAt)}</p></div><Button variant="outline" disabled={q.isFetching} onClick={() => q.refetch()}>Refresh status</Button></div>
        <Status order={order} />
        <div className="flex items-center gap-4 border-t pt-4"><ProductThumb image={order.listingSnapshot.images[0]} title={order.listingSnapshot.title} /><div><h3 className="font-semibold">{order.listingSnapshot.title}</h3><p className="text-sm text-muted-foreground">{order.listingSnapshot.sellerName} · Quantity 1</p><p className="mt-2"><Price amount={order.amount} /></p></div></div>
        {order.shippingAddress && <div className="space-y-1 border-t pt-4 text-sm"><h3 className="mb-2 font-semibold">Delivery details</h3><p>{order.shippingAddress.name}</p><p>{order.shippingAddress.phone}</p><p>{[order.shippingAddress.addressLine, order.shippingAddress.upazila, order.shippingAddress.district, order.shippingAddress.postalCode].filter(Boolean).join(", ")}</p></div>}
        {order.status === "pending" && <p className="text-sm text-muted-foreground">{order.reservationExpired ? "Reservation time has elapsed. Payment reconciliation may still be required." : "Reservation expires " + date(order.reservationExpiry) + " (BD time)."}</p>}
        {order.refundPending && <p className="text-sm font-semibold">Refund pending verification.</p>}
      </section>
      <section className={panel}><h2 className="font-heading text-xl font-bold">Order timeline</h2>
        {order.statusHistory?.length ? <ol className="mt-4 space-y-4 border-l-2 border-primary/20 pl-5">
          {order.statusHistory.map((entry, index) => <li key={entry.status + ":" + entry.at + ":" + index} className="relative">
            <span className="absolute -left-[27px] top-1.5 size-3 rounded-full border-2 border-card bg-primary" aria-hidden="true" />
            <p className="font-semibold capitalize">{entry.status}</p><p className="text-xs text-muted-foreground">{date(entry.at)} (BD time)</p>
            {entry.reason && <p className="text-sm text-muted-foreground">{entry.reason}</p>}
          </li>)}
        </ol> : <p className="mt-3 text-sm text-muted-foreground">No timeline entries available. Current status: {order.status}.</p>}
      </section></div>
      <div className="space-y-5">
        <PaymentPanel key={order.id + ":payment"} order={order} userId={userId} resultPage={resultPage} refreshOrder={refreshOrder} historyPath={basePath === "/dashboard/user/orders" || basePath === "/dashboard/seller/purchases" ? "/dashboard/user/payments" : "/payments"} />
        <OrderActions key={order.id + ":actions"} order={order} userId={userId} onOrderChange={onOrderChange} />
      </div>
    </div>
  </div>;
}
export function OrderDetailPage({ resultPage = false }: { resultPage?: boolean }) {
  const params = useParams<{ id: string; orderId: string }>();
  const id = resultPage ? params.orderId : params.id;
  if (!isListingId(id)) return <main className={`${container} py-12`}>Invalid order. <Link href="/orders" className={secondaryLink}>My orders</Link></main>;
  const path = resultPage ? "/payment/" + id + "/result" : "/orders/" + id;
  return <ProtectedCommerce title={resultPage ? "Payment result" : "Order details"} path={path}>{profile => <OrderContent key={profile.id + ":" + id} id={id} userId={profile.id} resultPage={resultPage} />}</ProtectedCommerce>;
}
