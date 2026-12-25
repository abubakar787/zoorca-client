import { Suspense } from "react";
import { WishlistPage } from "@/components/commerce/wishlist-page";
export const metadata = { title: "My wishlist", robots: { index: false, follow: false } };
export default function Page() {
  return <Suspense fallback={<main className="p-8" role="status">Loading…</main>}><WishlistPage /></Suspense>;
}
