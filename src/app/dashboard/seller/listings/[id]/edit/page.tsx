import { SellerEditListing } from "@/components/dashboard/seller-listings";
import { Suspense } from "react";
export default function Page(){return <Suspense fallback={<p role="status">Loading…</p>}><SellerEditListing/></Suspense>;}
