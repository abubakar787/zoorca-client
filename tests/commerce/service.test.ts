import { test } from "node:test";
import assert from "node:assert/strict";
import { getAvailableListing, getWishlistState, setWishlist, getWishlist, createOrder, getOrders, getOrder, cancelOrder } from "../../src/services/commerce";

const id = "a".repeat(24), other = "b".repeat(24);
const listing = { id, title: "DEMO — Shoe", description: "Demo", category: "Footwear", categorySlug: "footwear", condition: "new", price: 1990, currency: "BDT", location: "Cumilla", images: [], seller: { id: "seller", name: "Demo seller" }, isFeatured: false };
const shipping = { name: "Test Buyer", phone: "01712345678", addressLine: "Demo address only", district: "Cumilla" };
const order = { id: other, listingId: id, orderNumber: "ZC-DEMO", buyerId: "buyer", sellerId: "seller", amount: 1990, currency: "BDT", status: "pending", paymentStatus: "pending", refundPending: false, listingSnapshot: { title: listing.title, images: [], sellerName: "Demo", price: 1990 }, reservationExpiry: "2026-12-25T17:00:00Z", reservationExpired: false, createdAt: "2026-12-25T16:30:00Z", shippingAddress: shipping };
const meta = { page: 1, limit: 12, total: 1, totalPages: 1 };
const state = { listingId: id, saved: true, count: 1, changed: true };
const ok = (data: unknown) => new Response(JSON.stringify({ success: true, data }), { status: 200 });
test("mocked public requests do not treat server failure as an unavailable product", async () => {
  const original = globalThis.fetch;
  try {
    globalThis.fetch = async (url, options) => { assert.match(String(url), new RegExp("/api/v1/listings/" + id + "$")); assert.equal(options?.credentials, "omit"); return ok(listing); };
    assert.equal((await getAvailableListing(id))?.title, listing.title);
    globalThis.fetch = async () => new Response(null, { status: 404 });
    assert.equal(await getAvailableListing(id), null);
    globalThis.fetch = async () => new Response(null, { status: 503 });
    await assert.rejects(getAvailableListing(id));
  } finally { globalThis.fetch = original; }
});
test("mocked wishlist, checkout and order endpoints use cookie-backed token, exact methods and schemas", async () => {
  const original = globalThis.fetch;
  const seen: string[] = [];
  try {
    globalThis.fetch = async (url, options) => {
      const parsed = new URL(String(url));
      const method = options?.method ?? "GET";
      if (parsed.pathname === "/api/auth/token") {
        assert.equal(options?.credentials, "include");
        return new Response(JSON.stringify({ token: "header.payload.signature" }));
      }
      assert.equal(new Headers(options?.headers).get("Authorization"), "Bearer header.payload.signature");
      assert.equal(options?.credentials, "omit");
      seen.push(method + " " + parsed.pathname + parsed.search);
      if (parsed.pathname === "/api/v1/wishlist/" + id) return ok({ ...state, saved: method !== "DELETE" });
      if (parsed.pathname === "/api/v1/wishlist") return new Response(JSON.stringify({ success: true, data: [{ listingId: id, available: false, listing: null }], meta }));
      if (parsed.pathname === "/api/v1/orders" && method === "POST") {
        const body = JSON.parse(String(options?.body));
        assert.deepEqual(Object.keys(body).sort(), ["listingId", "requestId", "shippingAddress"]);
        assert.deepEqual(body.shippingAddress, shipping);
        return new Response(JSON.stringify({ success: true, data: order, created: true }), { status: 201 });
      }
      if (parsed.pathname === "/api/v1/orders/me") return new Response(JSON.stringify({ success: true, data: [order], meta }));
      if (parsed.pathname === "/api/v1/orders/" + other) return ok(order);
      if (parsed.pathname === "/api/v1/orders/" + other + "/cancel") {
        assert.equal(method, "PATCH"); assert.equal(options?.body, "{}");
        return ok({ ...order, status: "cancelled" });
      }
      throw new Error("Unexpected endpoint");
    };
    assert.equal((await getWishlistState(id)).saved, true);
    assert.equal((await setWishlist(id, true)).saved, true);
    assert.equal((await setWishlist(id, false)).saved, false);
    assert.equal((await getWishlist(1)).meta.total, 1);
    assert.equal((await createOrder({ listingId: id, shippingAddress: shipping, requestId: "123e4567-e89b-42d3-a456-426614174000" })).paymentStatus, "pending");
    assert.equal((await getOrders(1)).data[0].id, other);
    assert.equal((await getOrder(other)).status, "pending");
    assert.equal((await cancelOrder(other)).status, "cancelled");
    assert.deepEqual(seen, ["GET /api/v1/wishlist/" + id, "PUT /api/v1/wishlist/" + id, "DELETE /api/v1/wishlist/" + id, "GET /api/v1/wishlist?page=1&limit=12", "POST /api/v1/orders", "GET /api/v1/orders/me?page=1&limit=12", "GET /api/v1/orders/" + other, "PATCH /api/v1/orders/" + other + "/cancel"]);
  } finally { globalThis.fetch = original; }
});
