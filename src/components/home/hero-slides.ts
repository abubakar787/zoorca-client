import { collections, collectionHref } from "../../config/navigation";
import type { Listing } from "../../types/catalog";

type Collection = (typeof collections)[number];
type BaseSlide = {
  /** Slot key stays stable even when a newer listing replaces the current one. */
  key: string;
  category: Collection;
  categoryHref: string;
  image: string;
};
export type HeroSlide =
  | (BaseSlide & {
      kind: "product";
      title: string;
      price: number;
      currency: string;
      condition: Listing["condition"];
      seller: string | null;
      demo: boolean;
      orderHref: string;
      listingId: string;
    })
  | (BaseSlide & {
      kind: "collection";
      title: string;
      description: string;
    });

// Friendly category campaigns are used only when public product data is unavailable.
const campaigns: Record<Collection["slug"], { title: string; description: string }> = {
  footwear: { title: "Step into your own style.", description: "Explore footwear for everyday comfort and special occasions." },
  "three-piece": { title: "Every detail. Every occasion.", description: "Discover beautifully styled three-piece collections." },
  saree: { title: "Timeless style, gracefully worn.", description: "Discover sarees for celebrations and everyday elegance." },
  "t-shirt": { title: "Your everyday essentials.", description: "Browse relaxed, versatile T-shirts and casual favourites." },
  panjabi: { title: "Tradition, with a modern touch.", description: "Find Panjabi styles for the moments that matter." },
};

/** Only exact HTTPS public image URLs are accepted, never an arbitrary redirect/link. */
export function publicPhoto(images: readonly string[]): string | null {
  for (const image of images) {
    try {
      const url = new URL(image);
      if (url.protocol === "https:" && !url.username && !url.password) return url.href;
    } catch {
      // Ignore invalid URLs and try the next picture in the real gallery.
    }
  }
  return null;
}

/** Each category has up to five newest approved product slides, in category order.
 *  Empty categories get one collection fallback; never fabricate listings.
 *  The original 75 text-card fixtures are intentionally excluded.
 *  Server's newest order is retained within each category.
 */
export const HERO_PRODUCTS_PER_CATEGORY = 5;
export function buildHeroSlides(results: readonly (readonly Listing[])[]): HeroSlide[] {
  const slides: HeroSlide[] = [];
  const seen = new Set<string>();
  for (const [categoryIndex, category] of collections.entries()) {
    const candidates: HeroSlide[] = [];
    for (const item of results[categoryIndex] ?? []) {
      const image = publicPhoto(item.images);
      if (!image || item.categorySlug !== category.slug ||
          !/^[a-f0-9]{24}$/i.test(item.id) || seen.has(item.id) ||
          item.description.includes("ZOORCA_DEMO_CATALOG_V1")) continue;
      const demo = /^DEMO\s*[—–:-]/i.test(item.title) ||
        item.description.includes("ZOORCA_PHOTO_DEMO_V1");
      const title = item.title.replace(/^DEMO\s*[—–:-]\s*/i, "").trim() || item.title;
      candidates.push({
        kind: "product", key: `${category.slug}:${candidates.length}`,
        category, categoryHref: collectionHref(category.slug),
        image, title, price: item.price, currency: item.currency,
        condition: item.condition, seller: item.seller?.name ?? null, demo,
        listingId: item.id,
        // This intent opens the real details route. The later authenticated checkout
        // phase will handle the order; no order or payment is created here.
        orderHref: `/listings/${encodeURIComponent(item.id)}?intent=order`,
      });
      seen.add(item.id);
      if (candidates.length === HERO_PRODUCTS_PER_CATEGORY) break;
    }
    if (candidates.length) {
      slides.push(...candidates);
    } else {
      slides.push({
        kind: "collection", key: `${category.slug}:0`, category,
        categoryHref: collectionHref(category.slug), image: category.image,
        ...campaigns[category.slug],
      });
    }
  }
  return slides;
}

/** Presentation key changes when the product itself changes after a refetch. */
export function heroContentKey(slide: HeroSlide): string {
  return slide.kind === "product" ? `${slide.key}:${slide.listingId}` : `${slide.key}:collection`;
}
