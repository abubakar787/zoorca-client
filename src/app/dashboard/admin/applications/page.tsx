import { Suspense } from "react";
import { AdminApplications } from "@/components/dashboard/admin/admin-accounts";
export default function Page(){return <Suspense fallback={<p role="status">Loading…</p>}><AdminApplications/></Suspense>;}
