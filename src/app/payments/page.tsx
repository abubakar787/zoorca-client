import { Suspense } from "react";
import { PaymentsPage } from "@/components/commerce/payments-page";
export const metadata = { title: "Payment history", robots: { index: false, follow: false } };
export default function Page() { return <Suspense fallback={<main className="p-8" role="status">Loading payment history…</main>}><PaymentsPage /></Suspense>; }
