import { Suspense } from "react";
import { AdminTransactions } from "@/components/dashboard/admin/admin-commerce";
export default function Page(){return <Suspense fallback={<p role="status">Loading…</p>}><AdminTransactions/></Suspense>;}
