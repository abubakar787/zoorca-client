"use client";
import Link from "next/link";
import { useQuery } from "@tanstack/react-query";
import { useState } from "react";
import { CreditCard } from "lucide-react";
import { Button } from "@/components/ui/button";
import { secondaryLink } from "@/components/shared/styles";
import { getPayments, getSellerPayments } from "@/services/payment";
import { providerLabel } from "@/lib/payment-model";
import { EmptyCommerce, panel, Pagination, Price, ProtectedCommerce } from "./commerce-ui";

export function PaymentsContent({ userId, basePath = "/orders", sales = false }: { userId: string; basePath?: string; sales?: boolean }) {
  const [page, setPage] = useState(1);
  const query = useQuery({ queryKey: ["private", "payments", userId, sales ? "sales-list" : "list", page], queryFn: ({ signal }) => sales ? getSellerPayments(page, signal) : getPayments(page, signal), retry: false, staleTime: 0 });
  if (query.isPending) return <section className={panel} role="status">Loading payment history…</section>;
  if (query.isError) return <section className={panel}>Could not load payments. <Button variant="outline" onClick={() => query.refetch()}>Retry</Button></section>;
  if (!query.data.meta.total) return <EmptyCommerce title="No payments yet" description="Verified payment attempts for your orders will appear here." />;
  return <><p className="mb-3 text-sm text-muted-foreground">{query.data.meta.total} payment records</p><div className="space-y-3">{query.data.data.map(payment => <article key={payment.id} className="flex flex-wrap items-center gap-4 rounded-xl border bg-card p-4">
    <span className="grid size-12 shrink-0 place-items-center rounded-xl bg-accent text-primary"><CreditCard className="size-5" /></span>
    <div className="min-w-0 flex-1 space-y-1"><p className="break-all text-xs text-muted-foreground">{payment.transactionId}</p><p className="font-semibold">{providerLabel(payment.provider)}</p><p className="text-xs capitalize">{payment.status.replace(/_/g, " ")}{payment.requiresReview ? " · Review required" : ""}</p></div>
    <Price amount={payment.amount} currency={payment.currency} /><Link href={basePath + "/" + payment.orderId} className={secondaryLink}>View order</Link>
  </article>)}</div><Pagination page={page} totalPages={query.data.meta.totalPages} onChange={setPage} /></>;
}
export function PaymentsPage() { return <ProtectedCommerce title="Payment history" path="/payments">{profile => <PaymentsContent key={profile.id} userId={profile.id} />}</ProtectedCommerce>; }
