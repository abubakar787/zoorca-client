import { Suspense } from "react";
import { AdminUserDetail } from "@/components/dashboard/admin/admin-accounts";
export default function Page(){return <Suspense fallback={<p role="status">Loading…</p>}><AdminUserDetail/></Suspense>;}
