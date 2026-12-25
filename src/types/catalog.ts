import { z } from "zod";

// Runtime validation mirrors the existing Express public response, not private fields.
export const listingSchema = z.object({
  id: z.string().regex(/^[a-fA-F0-9]{24}$/),
  title: z.string(), description: z.string(),
  category: z.string().nullable(), categorySlug: z.string().nullable(),
  condition: z.enum(["new", "used"]), price: z.number().nonnegative(),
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
export const aiResponseSchema = z.object({
  success: z.literal(true),
  data: z.object({
    message: z.string(),
    products: z.array(z.object({
      id: z.string().regex(/^[a-fA-F0-9]{24}$/), title: z.string(), price: z.number(),
      currency: z.string(), location: z.string(),
    })),
  }),
});
export type Listing = z.infer<typeof listingSchema>;
export type ListingsResponse = z.infer<typeof listingsResponseSchema>;
