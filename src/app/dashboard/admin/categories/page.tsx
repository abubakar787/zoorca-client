import { Suspense } from "react";
import { AdminCategories } from "@/components/dashboard/admin/admin-catalogue";
export default function Page(){return <Suspense fallback={<p role="status">Loading…</p>}><AdminCategories/></Suspense>;}
