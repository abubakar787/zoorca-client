import { Suspense } from "react";
import { AdminApplicationDetail } from "@/components/dashboard/admin/admin-accounts";
export default function Page(){return <Suspense fallback={<p role="status">Loading…</p>}><AdminApplicationDetail/></Suspense>;}
