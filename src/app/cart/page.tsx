import { Suspense } from "react";
import { CartPage } from "@/components/commerce/cart-page";
export const metadata = { title: "Shopping cart", robots: { index: false, follow: false } };
export default function Page() {
  return <Suspense fallback={<main className="p-8" role="status">Loading…</main>}><CartPage /></Suspense>;
}
