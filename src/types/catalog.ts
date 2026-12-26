import { LISTING_CONDITIONS } from "@/lib/listing-condition";
import { z } from "zod";

// Runtime validation mirrors the existing Express public response, not private fields.
export const listingSchema = z.object({
  id: z.string().regex(/^[a-fA-F0-9]{24}$/),
  title: z.string(), description: z.string(),
  category: z.string().nullable(), categorySlug: z.string().nullable(),
  condition: z.enum(LISTING_CONDITIONS), price: z.number().nonnegative(),
  currency: z.string(), location: z.string(), images: z.array(z.string()),
  seller: z.object({ id: z.string(), name: z.string() }).nullable(),
  isFeatured: z.boolean(),
  sizes: z.array(z.string()).optional(), colors: z.array(z.string()).optional(),
});
export const listingsResponseSchema = z.object({
  success: z.literal(true), data: z.array(listingSchema),
  meta: z.object({ page: z.number(), limit: z.number(), total: z.number(), totalPages: z.number() }),
});
export const tickerResponseSchema = z.object({
  success: z.literal(true),
  data: z.array(z.discriminatedUnion("kind", [
    z.object({ kind: z.literal("announcement"), id: z.string(), message: z.string(), href: z.string().nullable().optional() }),
    z.object({ kind: z.literal("product"), id: z.string(), title: z.string(), price: z.number(), currency: z.string(), href: z.string() }),
  ])),
});
export const aiFiltersSchema = z.object({
  q: z.string().max(80).nullable(), category: z.string().regex(/^[a-z0-9]+(?:-[a-z0-9]+)*$/).max(100).nullable(),
  minPrice: z.number().nonnegative().max(10000000).nullable(), maxPrice: z.number().nonnegative().max(10000000).nullable(),
  condition: z.enum(LISTING_CONDITIONS).nullable(), location: z.string().max(80).nullable(),
  size: z.string().min(1).max(40).nullable().optional(), color: z.string().min(1).max(40).nullable().optional(),
  sort: z.enum(["newest", "oldest", "price_asc", "price_desc", "popular"]),
});
export const aiProductSchema = z.object({
  id: z.string().regex(/^[a-fA-F0-9]{24}$/), title: z.string(), price: z.number().positive(),
  currency: z.literal("BDT"), location: z.string(), category: z.string().nullable(),
  categorySlug: z.string().nullable(), condition: z.enum(LISTING_CONDITIONS),
  imageUrl: z.string().nullable(), sizes: z.array(z.string()).default([]), colors: z.array(z.string()).default([]),
});
export const aiResponseSchema = z.object({
  success: z.literal(true),
  data: z.object({
    kind: z.enum(["products", "empty", "faq", "clarify"]),
    message: z.string(), products: z.array(aiProductSchema).max(6),
    filters: aiFiltersSchema.optional(),
  }),
});
export type AiProduct = z.infer<typeof aiProductSchema>;
export type AiFilters = z.infer<typeof aiFiltersSchema>;
export type Listing = z.infer<typeof listingSchema>;
export type ListingsResponse = z.infer<typeof listingsResponseSchema>;
