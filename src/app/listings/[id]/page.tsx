import { Suspense } from "react";
import { ListingDetail } from "@/components/products/listing-detail";
export default function ListingPage() {
  return <Suspense fallback={<main className="p-12">Loading product…</main>}><ListingDetail /></Suspense>;
}
