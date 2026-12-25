import { z } from "zod";
import { idSchema, pageMeta, type Order, isDemo } from "@/lib/commerce-model";

export const providerSchema = z.enum(["stripe", "sslcommerz"]);
export type Provider = z.infer<typeof providerSchema>;
export const paymentSchema = z.object({
  id: idSchema, transactionId: z.string(), orderId: idSchema, provider: providerSchema,
  amount: z.number().nonnegative(), currency: z.literal("BDT"),
  status: z.enum(["creating", "pending", "paid", "expired", "review_required", "refunded"]),
  createdAt: z.string(), paidAt: z.string().nullable(), expiresAt: z.string(),
  verifiedAt: z.string().nullable(), requiresReview: z.boolean(),
  refundStatus: z.enum(["requested", "processing", "review_required", "succeeded"]).optional(),
});
export type Payment = z.infer<typeof paymentSchema>;
export const paymentListSchema = z.object({ success: z.literal(true), data: z.array(paymentSchema), meta: pageMeta });
export const paymentStartSchema = z.object({ success: z.literal(true), data: paymentSchema, checkoutUrl: z.string().nullable() });
export const paymentResultSchema = z.object({
  success: z.literal(true), data: paymentSchema,
  outcome: z.enum(["pending", "paid", "expired", "review_required", "ignored", "replay"]),
});
export const receiptSchema = z.object({
  receiptNumber: z.string(), paidAt: z.string(), currency: z.literal("BDT"), amount: z.number().nonnegative(),
  listingTitle: z.string(), sellerName: z.string(), buyerName: z.string().optional(),
});
export type Receipt = z.infer<typeof receiptSchema>;
export const reviewSchema = z.object({
  id: idSchema, orderId: idSchema, rating: z.number().int().min(1).max(5),
  comment: z.string(), isRemoved: z.boolean(), createdAt: z.string(),
});
export const orderReviewSchema = z.object({ eligible: z.boolean(), review: reviewSchema.nullable() });
export const reviewInputSchema = z.strictObject({
  orderId: idSchema, rating: z.number().int().min(1).max(5),
  comment: z.string().trim().min(3).max(1000).refine(v => !/[<>\u0000-\u0008\u000b\u000c\u000e-\u001f\u007f]/u.test(v), "Use plain text"),
});
export const sandboxPayments = process.env.NEXT_PUBLIC_SANDBOX_PAYMENTS_ENABLED === "true";
export function safeCheckoutUrl(provider: Provider, value: string | null): string | null {
  if (!value) return null;
  try {
    const url = new URL(value);
    const expected = provider === "stripe" ? "https://checkout.stripe.com" : "https://sandbox.sslcommerz.com";
    return url.origin === expected && !url.username && !url.password &&
      (provider === "stripe" || !url.hash) ? url.href : null;
  } catch { return null; }
}
export function canStartPayment(order: Order, payment: Payment | null, enabled = sandboxPayments): boolean {
  return enabled && isDemo(order.listingSnapshot.title) && order.status === "pending" &&
    order.paymentStatus === "pending" && !order.reservationExpired && !order.refundPending &&
    (!payment || (payment.provider === "stripe" && ["creating", "pending"].includes(payment.status) && !payment.requiresReview));
}
export function providerLabel(provider: Provider) { return provider === "stripe" ? "Stripe" : "SSLCOMMERZ"; }
export function canReview(order: Order) { return order.status === "delivered" && order.paymentStatus === "paid" && !order.refundPending; }
export function receiptText(receipt: Receipt): string {
  return [
    "ZOORCA FASHION & FOOTWEAR",
    "SANDBOX DEMONSTRATION RECEIPT — NOT A COMMERCIAL INVOICE",
    "Receipt: " + receipt.receiptNumber, "Paid at (ISO): " + receipt.paidAt,
    "Listing: " + receipt.listingTitle, "Seller: " + receipt.sellerName,
    ...(receipt.buyerName ? ["Buyer: " + receipt.buyerName] : []),
    "Amount: " + receipt.currency + " " + receipt.amount.toFixed(2),
    "Payment verified by the Zoorca backend.",
  ].join("\r\n");
}
