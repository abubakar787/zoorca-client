import {Suspense} from "react";
import {AdminRecovery} from "@/components/dashboard/admin/admin-recovery";
export const metadata={title:"Sales recovery",robots:{index:false,follow:false}};
export default function Page(){return <Suspense fallback={<p role="status">Loading recovery workspace…</p>}><AdminRecovery/></Suspense>;}
