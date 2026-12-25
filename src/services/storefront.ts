import { z } from "zod";
import { siteConfig } from "@/config/site";
import { listingSchema, listingsResponseSchema, tickerResponseSchema, aiResponseSchema } from "@/types/catalog";

/** Public requests only. Authenticated requests will have their own service. */
async function request<T>(path: string, schema: z.ZodType<T>, options?: RequestInit): Promise<T> {
  const response = await fetch(`${siteConfig.apiOrigin}/api/v1${path}`, {
    ...options, cache: "no-store",
    signal: options?.signal ?? AbortSignal.timeout(20_000),
    headers: { Accept: "application/json", ...options?.headers },
  });
  if (!response.ok) throw new Error(`Request failed (${response.status}). Please try again.`);
  return schema.parse(await response.json());
}
export function getListings(params: URLSearchParams, featured = false, signal?: AbortSignal) {
  return request(`/listings${featured ? "/featured" : ""}?${params.toString()}`, listingsResponseSchema, { signal });
}
export function getListing(id: string, signal?: AbortSignal) {
  return request(`/listings/${encodeURIComponent(id)}`, z.object({ success: z.literal(true), data: listingSchema }), { signal });
}
export function getTicker(signal?: AbortSignal) {
  return request("/product-updates", tickerResponseSchema, { signal });
}
export function chatWithAssistant(message: string, language: "en" | "bn") {
  // API key remains on Express. The real backend still enforces permitted origins and rate limits.
  return request("/ai/chat", aiResponseSchema, {
    method: "POST", headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ message, language, context: [] }),
  });
}
export const formatPrice = (price: number, currency = "BDT") =>
  new Intl.NumberFormat("en-BD", { style: "currency", currency, maximumFractionDigits: 2 }).format(price);

// Only allow a local route, not arbitrary announcement-controlled navigation.
export const safeLocalHref = (href: string | null | undefined) =>
  href && /^\/(?!\/)[^\\]*$/.test(href) ? href : "/listings";
