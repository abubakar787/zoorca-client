import type { Metadata } from "next";
import { connection } from "next/server";
import { cache, Suspense } from "react";
import { ListingDetail } from "@/components/products/listing-detail";
import { getListing } from "@/services/storefront";
import { siteConfig } from "@/config/site";
import { listingUrl, publicOrigin, productMetadata } from "@/lib/product-share";

type Props = { params: Promise<{ id: string }> };

// Share the public detail fetch within a single render. Unpublished/archived
// products are excluded by the existing Express public API.
const fetchPublicListing = cache(async (id: string) => {
  if (!/^[a-f0-9]{24}$/i.test(id)) return null;
  try { return (await getListing(id)).data; }
  catch { return null; }
});

function siteOrigin() {
  return publicOrigin(process.env.NEXT_PUBLIC_SITE_URL)
    ?? publicOrigin(process.env.VERCEL_PROJECT_PRODUCTION_URL
      ? `https://${process.env.VERCEL_PROJECT_PRODUCTION_URL}` : undefined)
    ?? "http://localhost:3000";
}

// Social crawlers do not need to execute client JavaScript to get product data.
export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { id } = await params;
  await connection();
  const item = await fetchPublicListing(id);
  if (!item) return {
    title: "Listing unavailable",
    description: "Explore available fashion and footwear at Zoorca.",
    robots: { index: false, follow: true },
  };
  return productMetadata(item, siteOrigin(), {
    name: siteConfig.name, fullName: siteConfig.fullName, fallbackImage: siteConfig.brand.wordmark,
  });
}

async function ProductContent({ params }: Props) {
  const { id } = await params;
  await connection();
  const listing = await fetchPublicListing(id);
  return <ListingDetail key={id} initialListing={listing ?? undefined} shareUrl={listingUrl(siteOrigin(), id)} />;
}

export default function ListingPage({ params }: Props) {
  return <Suspense fallback={<main className="p-12" aria-label="Loading product">Loading product…</main>}>
    <ProductContent params={params} />
  </Suspense>;
}
