import { Suspense } from "react";
import { AdminUsers } from "@/components/dashboard/admin/admin-accounts";
export default function Page(){return <Suspense fallback={<p role="status">Loading…</p>}><AdminUsers sellers/></Suspense>;}
