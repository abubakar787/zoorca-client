import { Suspense } from "react";
import { AdminOrders } from "@/components/dashboard/admin/admin-commerce";
export default function Page(){return <Suspense fallback={<p role="status">Loading…</p>}><AdminOrders/></Suspense>;}
