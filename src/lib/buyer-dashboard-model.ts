import { z } from "zod";
import { idSchema } from "@/lib/commerce-model";
import { reviewSchema } from "@/lib/payment-model";

const count = z.number().int().nonnegative().max(Number.MAX_SAFE_INTEGER);
const money = z.number().nonnegative();
const statusCount = z.object({ status: z.string(), count });
export const buyerAnalyticsSchema = z.object({
  currency: z.literal("BDT"), timeZone: z.literal("Asia/Dhaka"), asOf: z.string(),
  months: z.number().int().min(1).max(12),
  salesBasis: z.literal("currently_verified_paid_gmv"),
  summary: z.object({
    totalOrders: count, totalSpentMinor: count, totalSpent: money,
    verifiedPaidOrders: count, refundMarkedOrders: count, unverifiedPaidOrders: count,
    wishlistCount: count,
  }),
  orderStatusDistribution: z.array(statusCount),
  paymentStatusDistribution: z.array(statusCount),
  monthly: z.array(z.object({
    month: z.string().regex(/^\d{4}-(0[1-9]|1[0-2])$/), orders: count,
    verifiedPaidOrders: count, paidAmountMinor: count, paidAmount: money,
  })).max(12),
  recentOrders: z.array(z.object({
    id: idSchema, orderNumber: z.string(), listingId: idSchema, title: z.string(),
    amountMinor: count, amount: money, currency: z.literal("BDT"),
    status: z.string(), paymentStatus: z.string(), verifiedPaid: z.boolean(), createdAt: z.string(),
  })).max(10),
  recentReviews: z.array(reviewSchema).max(5),
});
export type BuyerAnalytics = z.infer<typeof buyerAnalyticsSchema>;
export const notificationSchema = z.object({
  id: idSchema, type: z.enum(["seller_application", "listing_moderation", "payment_success", "paid_order_received", "order_shipped", "order_delivered"]),
  title: z.string(), message: z.string(), resourceType: z.string(), resourceId: idSchema.nullable(),
  isRead: z.boolean(), readAt: z.string().nullable(), createdAt: z.string(),
});
export type DashboardNotification = z.infer<typeof notificationSchema>;
export type NotificationFilter = "all" | "read" | "unread";
/** Only link buyer-owned event types to buyer routes. Every destination still checks ownership. */
export function notificationHref(item: DashboardNotification): string | null {
  if (item.type === "seller_application") return "/dashboard/user/become-seller";
  if (["payment_success", "order_shipped"].includes(item.type) && item.resourceType === "order" && item.resourceId)
    return "/dashboard/user/orders/" + item.resourceId;
  return null;
}
export function barPercent(value: number, max: number): number {
  return max > 0 && Number.isFinite(value) && Number.isFinite(max) ? Math.max(0, Math.min(100, value / max * 100)) : 0;
}
