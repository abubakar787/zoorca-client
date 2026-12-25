// Run with npx tsx --test tests/commerce/model.test.ts (if tsx is installed).
import { test } from "node:test";
import assert from "node:assert/strict";
import { addEntry, CART_LIMIT, CART_TTL, normalizeCart, readCart, checkoutHref } from "../../src/lib/cart-model";
import { safeReturnTo } from "../../src/lib/auth-model";
import { checkoutSchema, orderSchema, wishlistState, wishlistItem } from "../../src/lib/commerce-model";

const id = "a".repeat(24);
const now = 1_800_000_000_000;
const shipping = { name: "Test Buyer", phone: "+8801712345678", addressLine: "Demo address only", district: "Cumilla" };
test("duplicates and future/expired dates never persist", () => {
  assert.deepEqual(normalizeCart([{ id, addedAt: now }, { id: id.toUpperCase(), addedAt: now }, { id: "b".repeat(24), addedAt: now - CART_TTL }, { id: "c".repeat(24), addedAt: now + 1 }, { id: "bad", addedAt: now }], now), [{ id, addedAt: now }]);
});
test("cart does not persist money, quantity or personal information", () => {
  assert.deepEqual(normalizeCart([{ id, addedAt: now, price: 1, quantity: 9, email: "demo@example.test" }], now), [{ id, addedAt: now }]);
  assert.deepEqual(readCart("{broken", now), []);
});
test("cart is bounded, case-normalized and a duplicate is not added", () => {
  const entries = Array.from({ length: CART_LIMIT }, (_, i) => ({ id: i.toString(16).padStart(24, "0"), addedAt: now }));
  assert.equal(addEntry(entries, id, now).result, "full");
  assert.equal(addEntry([{ id, addedAt: now }], id.toUpperCase(), now).result, "exists");
  assert.equal(addEntry([], id, now).result, "added");
  assert.equal(addEntry([], "bad", now).result, "invalid");
});
test("auth returns to the order intent without allowing off-site redirects", () => {
  assert.equal(safeReturnTo(checkoutHref(id)), checkoutHref(id));
  assert.equal(safeReturnTo("/orders/" + id), "/orders/" + id);
  for (const value of ["//evil.test", "https://evil.test", "/\\evil.test", "/checkout#bad", "/unknown"]) assert.equal(safeReturnTo(value), "/account");
});
test("checkout accepts only the backend fields and normalizes Bangladesh phone", () => {
  const payload = { listingId: id, shippingAddress: shipping, requestId: "123e4567-e89b-42d3-a456-426614174000" };
  assert.equal(checkoutSchema.parse(payload).shippingAddress.phone, "01712345678");
  assert.equal(checkoutSchema.safeParse({ ...payload, price: 1 }).success, false);
  assert.equal(checkoutSchema.safeParse({ ...payload, quantity: 3 }).success, false);
  assert.equal(checkoutSchema.safeParse({ ...payload, shippingAddress: { ...shipping, phone: "123" } }).success, false);
});
test("wishlist accepts unavailable entries, not guessed product attributes", () => {
  assert.equal(wishlistItem.safeParse({ listingId: id, available: false, listing: null }).success, true);
  assert.equal(wishlistState.safeParse({ listingId: id, saved: true, count: 4, changed: true }).success, true);
  assert.equal(wishlistState.safeParse({ listingId: id, saved: true, count: -1, changed: true }).success, false);
});
test("server reservation and payment status parse without inventing payment success", () => {
  const sample = { id, listingId: id, buyerId: "buyer", sellerId: "seller", orderNumber: "ZC-DEMO", amount: 1990, currency: "BDT", status: "pending", paymentStatus: "pending", refundPending: false, listingSnapshot: { title: "DEMO — Shoe", images: [], sellerName: "Demo", price: 1990 }, reservationExpiry: "2026-12-25T17:00:00Z", reservationExpired: false, createdAt: "2026-12-25T16:30:00Z", shippingAddress: shipping };
  assert.equal(orderSchema.parse(sample).paymentStatus, "pending");
  assert.equal(orderSchema.safeParse({ ...sample, paymentStatus: "success" }).success, false);
});
