import { Suspense } from "react";
import { OrderDetailPage } from "@/components/commerce/orders-page";
export const metadata = { title: "Payment result", robots: { index: false, follow: false } };
export default function Page() { return <Suspense fallback={<main className="p-8" role="status">Checking payment…</main>}><OrderDetailPage resultPage /></Suspense>; }
