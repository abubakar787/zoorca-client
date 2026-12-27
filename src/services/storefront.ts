import { z } from "zod";
import { siteConfig } from "@/config/site";
import { normalizeAiSearchFilters } from "@/lib/ai-search-keyword";
import { listingSchema, listingsResponseSchema, tickerResponseSchema, aiResponseSchema, type AiFilters } from "@/types/catalog";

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
export class AssistantRequestError extends Error {
  constructor(public readonly status: number) { super("Assistant request failed"); }
}
export async function chatWithAssistant(message: string, language: "en" | "bn", previousFilters?: AiFilters, signal?: AbortSignal) {
  // Only public search criteria are carried over; no raw transcripts, session or API key.
  const response = await fetch(siteConfig.apiOrigin + "/api/v1/ai/chat", {
    method: "POST", cache: "no-store", credentials: "omit", redirect: "error",
    headers: { "Content-Type": "application/json", Accept: "application/json" },
    signal: signal ? AbortSignal.any([signal, AbortSignal.timeout(40_000)]) : AbortSignal.timeout(40_000),
    body: JSON.stringify({ message, language, context: [], previousFilters: previousFilters ? normalizeAiSearchFilters(previousFilters) : undefined }),
  });
  if (!response.ok) throw new AssistantRequestError(response.status);
  const reply = aiResponseSchema.parse(await response.json());
  // Also normalize an older server response during a rolling deployment.
  if (reply.data.filters) reply.data.filters = normalizeAiSearchFilters(reply.data.filters);
  return reply;
}
export const formatPrice = (price: number, currency = "BDT") =>
  new Intl.NumberFormat("en-BD", { style: "currency", currency, maximumFractionDigits: 2 }).format(price);

// Only allow a local route, not arbitrary announcement-controlled navigation.
export const safeLocalHref = (href: string | null | undefined) =>
  href && /^\/(?!\/)[^\\]*$/.test(href) ? href : "/listings";
