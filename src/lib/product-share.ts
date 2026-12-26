import { conditionLabel } from "@/lib/listing-condition";
/** Shared, pure helpers for the canonical product URL and social share targets.
 * Public origin is explicit. Never build a public URL from an untrusted Host header.
 */
import type { Listing } from "../types/catalog";

export function publicOrigin(value: string | undefined): string | null {
  if (!value) return null;
  try {
    const u = new URL(value);
    if (!["http:", "https:"].includes(u.protocol) || u.username || u.password ||
        u.pathname !== "/" || u.search || u.hash) return null;
    return u.origin;
  } catch { return null; }
}

export function listingUrl(origin: string, id: string): string {
  return new URL(`/listings/${encodeURIComponent(id)}`, origin).href;
}

export function sharePhoto(images: readonly string[]): string | null {
  for (const photo of images) {
    try {
      const u = new URL(photo);
      if (u.protocol === "https:" && !u.username && !u.password) return u.href;
    } catch { /* continue to another real product image */ }
  }
  return null;
}

export function shareSummary(item: Pick<Listing, "description" | "condition" | "price" | "currency">): string {
  const condition = conditionLabel(item.condition);
  const price = `${item.currency} ${new Intl.NumberFormat("en-BD", { maximumFractionDigits: 2 }).format(item.price)}`;
  const description = item.description.replace(/\s+/g, " ").trim();
  const prefix = `${condition} · ${price}`;
  return description ? `${prefix} — ${description}`.slice(0, 220) : prefix;
}

export function shareTargets(url: string, title: string) {
  const build = (base: string, params: Record<string,string>) =>
    `${base}?${new URLSearchParams(params).toString()}`;
  return {
    facebook: build("https://www.facebook.com/sharer/sharer.php", { u: url }),
    whatsapp: build("https://api.whatsapp.com/send", { text: `${title}\n${url}` }),
    linkedin: build("https://www.linkedin.com/sharing/share-offsite/", { url }),
    x: build("https://twitter.com/intent/tweet", { text: title, url }),
  };
}

/** Local-development links cannot be fetched by external social crawlers. */
export function isPublicShareUrl(value: string): boolean {
  try {
    const u = new URL(value);
    const host = u.hostname.toLowerCase();
    return u.protocol === "https:" && !["localhost", "127.0.0.1", "[::1]"].includes(host) &&
      !host.endsWith(".local") && !host.endsWith(".localhost") && !/^\d+\.\d+\.\d+\.\d+$/.test(host);
  } catch { return false; }
}

/** One source of truth for server-rendered social metadata and canonical links. */
export function productMetadata(item: Listing, origin: string, brand: {
  name: string; fullName: string; fallbackImage: string;
}) {
  const url = listingUrl(origin, item.id);
  const title = `${item.title} | ${brand.name}`;
  const description = shareSummary(item);
  const image = sharePhoto(item.images) ?? new URL(brand.fallbackImage, origin).href;
  return {
    title: item.title,
    description,
    alternates: { canonical: url },
    openGraph: {
      type: "website" as const, siteName: brand.fullName, title, description, url,
      images: [{ url: image, alt: item.title }],
    },
    twitter: { card: "summary_large_image" as const, title, description, images: [{ url: image, alt: item.title }] },
  };
}
