import { Suspense } from "react";
import { AdminNotifications } from "@/components/dashboard/admin/admin-personal";
export default function Page(){return <Suspense fallback={<p role="status">Loading…</p>}><AdminNotifications/></Suspense>;}
