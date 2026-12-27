import { z } from "zod";
import { siteConfig } from "@/config/site";
import { listingSchema } from "@/types/catalog";
import { privateRequest } from "@/services/account";
import { checkoutSchema, idSchema, orderSchema, pageMeta, wishlistItem, wishlistState } from "@/lib/commerce-model";

const response = <T>(data: z.ZodType<T>) => z.object({ success: z.literal(true), data });
const page = <T>(item: z.ZodType<T>) => z.object({ success: z.literal(true), data: z.array(item), meta: pageMeta });
const id = (value: string) => idSchema.parse(value).toLowerCase();
export async function getAvailableListing(listingId: string, signal?: AbortSignal) {
  const res = await fetch(siteConfig.apiOrigin + "/api/v1/listings/" + id(listingId), {
    cache: "no-store", credentials: "omit", headers: { Accept: "application/json" },
    signal: signal && typeof AbortSignal.any === "function"
      ? AbortSignal.any([signal, AbortSignal.timeout(20_000)])
      : signal ?? AbortSignal.timeout(20_000),
  });
  if (res.status === 404) return null;
  if (!res.ok) throw new Error("Could not verify product availability. Please try again.");
  return response(listingSchema).parse(await res.json()).data;
}
export function getWishlist(pageNumber: number, signal?: AbortSignal) {
  return privateRequest("/wishlist?page=" + pageNumber + "&limit=12", page(wishlistItem), { signal });
}
export async function getWishlistState(listingId: string, signal?: AbortSignal) {
  return (await privateRequest("/wishlist/" + id(listingId), response(wishlistState), { signal })).data;
}
export async function setWishlist(listingId: string, saved: boolean) {
  return (await privateRequest("/wishlist/" + id(listingId), response(wishlistState), { method: saved ? "PUT" : "DELETE" })).data;
}
export async function createOrder(input: z.input<typeof checkoutSchema>) {
  const body = checkoutSchema.parse(input);
  return (await privateRequest("/orders", response(orderSchema).extend({ created: z.boolean() }), {
    method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify(body),
  })).data;
}
// Read-only response recovery: a successful null distinguishes a missing
// reservation from network errors or a server without the new endpoint.
export async function recoverCheckoutRequest(requestId:string, signal?:AbortSignal) {
  const key=z.string().uuid().parse(requestId).toLowerCase();
  const schema=z.object({id:idSchema,status:orderSchema.shape.status}).nullable();
  return (await privateRequest("/orders/requests/"+encodeURIComponent(key),response(schema),{signal})).data;
}
export function getOrders(pageNumber: number, signal?: AbortSignal) {
  return privateRequest("/orders/me?page=" + pageNumber + "&limit=12", page(orderSchema), { signal });
}
export async function getOrder(orderId: string, signal?: AbortSignal) {
  return (await privateRequest("/orders/" + id(orderId), response(orderSchema), { signal })).data;
}
export async function cancelOrder(orderId: string) {
  return (await privateRequest("/orders/" + id(orderId) + "/cancel", response(orderSchema), {
    method: "PATCH", headers: { "Content-Type": "application/json" }, body: "{}",
  })).data;
}
