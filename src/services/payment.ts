import { z } from "zod";
import { privateRequest } from "@/services/account";
import { idSchema, orderSchema, pageMeta } from "@/lib/commerce-model";
import { paymentSchema, paymentListSchema, paymentStartSchema, paymentResultSchema, providerSchema, receiptSchema, reviewSchema, orderReviewSchema, reviewInputSchema, safeCheckoutUrl, type Provider } from "@/lib/payment-model";
const response = <T>(data: z.ZodType<T>) => z.object({ success: z.literal(true), data });
const id = (value: string) => idSchema.parse(value).toLowerCase();
const json = (body: object, method = "POST"): RequestInit => ({ method, headers: { "Content-Type": "application/json" }, body: JSON.stringify(body) });

export async function getPaymentStatus(orderId: string, signal?: AbortSignal) {
  const result = await privateRequest("/payments/" + id(orderId) + "/status", response(paymentSchema.nullable()), { signal });
  if (result.data && result.data.orderId !== id(orderId)) throw new Error("Payment order mismatch");
  return result.data;
}
export async function initiatePayment(orderId: string, method: Provider) {
  const normalized = id(orderId);
  const result = await privateRequest("/payments/" + normalized + "/initiate", paymentStartSchema, json({ method: providerSchema.parse(method) }));
  if (result.data.orderId !== normalized || result.data.provider !== method) throw new Error("Unexpected payment response");
  const checkoutUrl = safeCheckoutUrl(method, result.checkoutUrl);
  if (result.checkoutUrl && !checkoutUrl) throw new Error("Untrusted checkout destination");
  return { ...result, checkoutUrl };
}
export async function reconcilePayment(orderId: string, action: "reconcile" | "cancel" = "reconcile") {
  const normalized = id(orderId);
  const result = await privateRequest("/payments/" + normalized + "/" + action, paymentResultSchema, json({}));
  if (result.data.orderId !== normalized) throw new Error("Payment order mismatch");
  return result;
}
export function getPayments(page: number, signal?: AbortSignal) {
  return privateRequest("/payments/me?page=" + page + "&limit=12", paymentListSchema, { signal });
}
export async function getReceipt(orderId: string) {
  return (await privateRequest("/orders/" + id(orderId) + "/receipt", response(receiptSchema))).data;
}
export async function confirmDelivery(orderId: string) {
  return (await privateRequest("/orders/" + id(orderId) + "/deliver", response(orderSchema), json({}, "PATCH"))).data;
}
export async function getOrderReview(orderId: string, signal?: AbortSignal) {
  return (await privateRequest("/reviews/order/" + id(orderId), response(orderReviewSchema), { signal })).data;
}
export async function createReview(orderId: string, rating: number, comment: string) {
  return (await privateRequest("/reviews", response(reviewSchema), json(reviewInputSchema.parse({ orderId: id(orderId), rating, comment })))).data;
}

export function getSellerPayments(page:number, signal?:AbortSignal) {
  return privateRequest("/payments/sales?page=" + z.number().int().positive().parse(page) + "&limit=12", paymentListSchema, {signal});
}
export function getSellerSales(page: number, signal?: AbortSignal) {
  return privateRequest("/seller/sales?page=" + page + "&limit=12", z.object({ success: z.literal(true), data: z.array(orderSchema), meta: pageMeta }), { signal });
}
export async function shipOrder(orderId: string) {
  return (await privateRequest("/seller/sales/" + id(orderId) + "/ship", response(orderSchema), json({}, "PATCH"))).data;
}
