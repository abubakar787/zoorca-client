import { Suspense } from "react";
import type { Metadata } from "next";
import { CatalogBrowser } from "@/components/products/catalog-browser";
export const metadata: Metadata = { title: "Browse listings" };

// The client search component is isolated in Suspense for Next.js Cache Components.
export default function ListingsPage() {
  return <Suspense fallback={<main className="mx-auto max-w-6xl p-12">Loading catalog…</main>}><CatalogBrowser /></Suspense>;
}
