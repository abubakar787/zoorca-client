import { BuyerOrder } from "@/components/dashboard/buyer-pages";
import { Suspense } from "react";
export default function Page(){return <Suspense fallback={<p role="status">Loading order…</p>}><BuyerOrder/></Suspense>;}
