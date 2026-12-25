import { Suspense } from "react";
import { SellerSalesPage } from "@/components/commerce/seller-sales-page";
export const metadata = { title: "My sales", robots: { index: false, follow: false } };
export default function Page() { return <Suspense fallback={<main className="p-8" role="status">Loading sales…</main>}><SellerSalesPage /></Suspense>; }
