import { Suspense } from "react";
import { CheckoutPage } from "@/components/commerce/checkout-page";
export const metadata = { title: "Checkout", robots: { index: false, follow: false } };
export default function Page() {
  return <Suspense fallback={<main className="p-8" role="status">Loading…</main>}><CheckoutPage /></Suspense>;
}
