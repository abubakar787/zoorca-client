import { SellerSale } from "@/components/dashboard/seller-pages";
import { Suspense } from "react";
export default function Page(){return <Suspense fallback={<p role="status">Loading…</p>}><SellerSale/></Suspense>;}
