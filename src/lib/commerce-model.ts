import { LISTING_CONDITIONS } from "@/lib/listing-condition";
import { z } from "zod";
import type { Profile } from "@/lib/auth-model";
export const idSchema = z.string().regex(/^[a-f0-9]{24}$/i);
export const canShop = (profile: Profile) => !profile.isBanned && (profile.role === "buyer" || profile.role === "seller");
export const pageMeta = z.object({ page: z.number(), limit: z.number(), total: z.number(), totalPages: z.number() });
export const wishlistState = z.object({ listingId: idSchema, saved: z.boolean(), count: z.number().int().nonnegative(), changed: z.boolean() });
export const wishlistItem = z.object({
  listingId: idSchema, available: z.boolean(),
  listing: z.object({ id: idSchema, title: z.string(), price: z.number().nonnegative(), currency: z.string(),
    condition: z.enum(LISTING_CONDITIONS), location: z.string(), category: z.string().nullable(),
    categorySlug: z.string().nullable(), imageUrl: z.string().nullable(), href: z.string() }).nullable(),
});
export const shippingSchema = z.strictObject({
  name: z.string().trim().min(2).max(100),
  phone: z.string().trim().regex(/^(?:\+8801|01)[3-9]\d{8}$/, "Enter a valid Bangladesh mobile number")
    .transform(value => value.startsWith("+880") ? "0" + value.slice(4) : value),
  addressLine: z.string().trim().min(5).max(300),
  district: z.string().trim().min(2).max(80),
  upazila: z.string().trim().min(2).max(80).optional(),
  postalCode: z.string().trim().regex(/^\d{4}$/).optional(),
});
export const checkoutSchema = z.strictObject({ listingId: idSchema, shippingAddress: shippingSchema, requestId: z.string().uuid() });
export type Shipping = z.infer<typeof shippingSchema>;
export const orderSchema = z.object({
  id: idSchema, listingId: idSchema, orderNumber: z.string(), buyerId: z.string().optional(), buyerName: z.string().optional(),
  sellerId: z.string(), amount: z.number().nonnegative(), currency: z.literal("BDT"),
  status: z.enum(["pending", "confirmed", "shipped", "delivered", "cancelled", "refunded"]),
  paymentStatus: z.enum(["pending", "paid", "failed", "refunded"]), refundPending: z.boolean(),
  listingSnapshot: z.object({ title: z.string(), images: z.array(z.string()), sellerName: z.string(), price: z.number().nonnegative() }),
  reservationExpiry: z.string(), reservationExpired: z.boolean(), createdAt: z.string(),
  shippingAddress: shippingSchema.optional(),
  paidAt: z.string().nullable().optional(), shippedAt: z.string().nullable().optional(), deliveredAt: z.string().nullable().optional(),
  statusHistory: z.array(z.object({ status: z.enum(["pending", "confirmed", "shipped", "delivered", "cancelled", "refunded"]), at: z.string(), reason: z.string().nullish() })).optional(),
});
export type Order = z.infer<typeof orderSchema>;
export const sandboxCheckout = process.env.NEXT_PUBLIC_SANDBOX_CHECKOUT_ENABLED === "true";
export function isDemo(title: string) { return /^DEMO\b/i.test(title); }
