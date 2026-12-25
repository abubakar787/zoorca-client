import { Suspense } from "react";
import { SellerSaleDetailPage } from "@/components/commerce/seller-sales-page";
export const metadata = { title: "Sale details", robots: { index: false, follow: false } };
export default function Page() { return <Suspense fallback={<main className="p-8" role="status">Loading sale…</main>}><SellerSaleDetailPage /></Suspense>; }
