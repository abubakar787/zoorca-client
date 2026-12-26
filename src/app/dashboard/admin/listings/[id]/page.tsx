import { Suspense } from "react";
import { AdminListingDetail } from "@/components/dashboard/admin/admin-catalogue";
export default function Page(){return <Suspense fallback={<p role="status">Loading…</p>}><AdminListingDetail/></Suspense>;}
