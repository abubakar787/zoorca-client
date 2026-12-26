import { conditionLabel } from "@/lib/listing-condition";
import Image from "next/image";
import Link from "next/link";
import { ImageOff, MapPin } from "lucide-react";
import type { Listing } from "@/types/catalog";
import { formatPrice } from "@/services/storefront";

// Public media is data-driven. Reject unsafe or unexpected URL schemes.
export function productImageUrl(url: string | undefined) {
  if (!url) return null;
  try { const parsed = new URL(url); return parsed.protocol === "https:" && !parsed.username && !parsed.password ? parsed.href : null; }
  catch { return null; }
}
export function ProductCard({ listing }: { listing: Listing }) {
  const image = productImageUrl(listing.images[0]);
  // Demo products stay explicitly identified even when they use authentic photos.
  const isDemo = listing.title.startsWith("DEMO —");
  return (
    <article className="group flex h-full min-w-0 flex-col rounded-xl border border-border bg-card p-3 transition-all hover:-translate-y-1 hover:shadow-lg motion-reduce:transform-none">
      <Link href={`/listings/${listing.id}`} className="relative block aspect-square overflow-hidden rounded-lg bg-muted" aria-label={listing.title}>
        {image ? <Image src={image} alt={listing.title} fill unoptimized sizes="(max-width:640px) 50vw, 20vw" className="object-contain transition-transform duration-500 group-hover:scale-105 motion-reduce:transform-none" />
          : <div className="grid h-full place-items-center text-muted-foreground"><ImageOff className="size-8" aria-hidden="true" /></div>}
      </Link>
      <div className="mt-3 flex flex-wrap items-center gap-2 text-xs">
        <span className={`rounded-full px-2 py-1 font-semibold ${listing.condition === "new" ? "bg-status-success/10 text-status-success" : "bg-accent text-primary"}`}>{conditionLabel(listing.condition)}</span>
        <span className="text-muted-foreground">{listing.category ?? "Fashion"}</span>
        {isDemo && <span className="rounded-full border border-primary/20 bg-accent px-2 py-1 font-semibold text-primary">Demo</span>}
      </div>
      <h3 className="mt-2 line-clamp-2 text-sm font-semibold"><Link href={`/listings/${listing.id}`}>{listing.title}</Link></h3>
      <p className="mt-1 line-clamp-2 min-h-8 text-xs leading-relaxed text-muted-foreground">{listing.description}</p>
      <p className="mt-2 text-xl font-bold text-primary">{formatPrice(listing.price, listing.currency)}</p>
      <p className="mt-1 mb-3 flex items-center gap-1 text-xs text-muted-foreground"><MapPin className="size-3 shrink-0" />{listing.location}</p>
      <Link href={`/listings/${listing.id}`} aria-label={`View details for ${listing.title}`} className="mt-auto flex min-h-11 items-center justify-center rounded-md bg-accent px-3 py-2 text-center text-xs font-semibold text-primary hover:bg-primary hover:text-primary-foreground">View details</Link>
    </article>
  );
}

export function ProductSkeleton() {
  return <div className="rounded-xl border bg-card p-3 animate-pulse motion-reduce:animate-none"><div className="aspect-square rounded-lg bg-muted" /><div className="mt-4 h-4 w-1/2 rounded bg-muted" /><div className="mt-3 h-4 rounded bg-muted" /><div className="mt-4 h-7 w-1/3 rounded bg-muted" /><div className="mt-10 h-9 rounded bg-muted" /></div>;
}
