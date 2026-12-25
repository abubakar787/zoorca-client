import { z } from "zod";
import { privateRequest } from "@/services/account";
import { idSchema, pageMeta } from "@/lib/commerce-model";
import { reviewSchema } from "@/lib/payment-model";
import { buyerAnalyticsSchema, notificationSchema, type NotificationFilter } from "@/lib/buyer-dashboard-model";

const envelope = <T extends z.ZodType>(data:T) => z.object({success:z.literal(true), data});
export async function getBuyerAnalytics(months: number, signal?: AbortSignal) {
  const n = z.number().int().min(1).max(12).parse(months);
  return (await privateRequest("/analytics/user?months=" + n, envelope(buyerAnalyticsSchema), { signal })).data;
}
export function getMyReviews(page: number, signal?: AbortSignal) {
  return privateRequest("/reviews/me?page=" + z.number().int().positive().parse(page) + "&limit=12",
    envelope(z.array(reviewSchema)).extend({meta:pageMeta}), {signal});
}
export function getNotifications(page:number, status:NotificationFilter, signal?:AbortSignal) {
  return privateRequest("/notifications?page=" + z.number().int().positive().parse(page) + "&limit=12&status=" + z.enum(["all","read","unread"]).parse(status),
    envelope(z.array(notificationSchema)).extend({meta:pageMeta.extend({unreadCount:z.number().int().nonnegative()})}), {signal});
}
const unreadSchema = z.object({unreadCount:z.number().int().nonnegative()});
export async function getUnreadCount(signal?:AbortSignal) {
  return (await privateRequest("/notifications/count", envelope(unreadSchema), {signal})).data.unreadCount;
}
export function markNotificationRead(id:string) {
  return privateRequest("/notifications/" + idSchema.parse(id) + "/read", envelope(notificationSchema).extend({changed:z.boolean()}), {method:"PATCH"});
}
export function markAllNotificationsRead() {
  return privateRequest("/notifications/read-all", envelope(z.object({updatedCount:z.number().int().nonnegative()})), {method:"PATCH"});
}
