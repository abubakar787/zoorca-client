import {Suspense} from "react";
import {AdminAnnouncements} from "@/components/dashboard/admin/admin-announcements";
export default function Page(){return <Suspense fallback={<p role="status">Loading announcements…</p>}><AdminAnnouncements/></Suspense>;}
