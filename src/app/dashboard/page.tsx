import { Suspense } from "react";
import { DashboardEntry } from "@/components/dashboard/dashboard-entry";
export const metadata = { title: "Your dashboard", robots: { index: false, follow: false } };
export default function Page() {
  return <Suspense fallback={<main className="p-10" role="status">Checking account…</main>}><DashboardEntry /></Suspense>;
}
