import { Suspense } from "react";
import { OrdersPage } from "@/components/commerce/orders-page";
export const metadata = { title: "My orders", robots: { index: false, follow: false } };
export default function Page() {
  return <Suspense fallback={<main className="p-8" role="status">Loading…</main>}><OrdersPage /></Suspense>;
}
