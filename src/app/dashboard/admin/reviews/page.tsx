import { Suspense } from "react";
import { AdminReviews } from "@/components/dashboard/admin/admin-commerce";
export default function Page(){return <Suspense fallback={<p role="status">Loading…</p>}><AdminReviews/></Suspense>;}
