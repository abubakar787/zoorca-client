import { test } from "node:test";
import assert from "node:assert/strict";
import { canStartPayment, safeCheckoutUrl, providerLabel, receiptText, canReview, reviewInputSchema, paymentStartSchema } from "../../src/lib/payment-model";
import { orderSchema } from "../../src/lib/commerce-model";
import { safeReturnTo } from "../../src/lib/auth-model";
import { getPaymentStatus, initiatePayment, reconcilePayment, getPayments, getReceipt, confirmDelivery, getOrderReview, createReview, getSellerSales, shipOrder } from "../../src/services/payment";
const id = "a".repeat(24), listingId = "b".repeat(24), pId = "c".repeat(24);
const order = orderSchema.parse({ id, listingId, orderNumber: "ZC-DEMO", buyerId: "buyer", sellerId: "seller", amount: 1500, currency: "BDT",
  status: "pending", paymentStatus: "pending", refundPending: false, listingSnapshot: { title: "DEMO — Shoes", images: [], sellerName: "Demo", price: 1500 },
  reservationExpiry: "2026-12-26T10:00:00Z", reservationExpired: false, createdAt: "2026-12-26T09:30:00Z",
});
const payment = paymentStartSchema.shape.data.parse({ id: pId, orderId: id, transactionId: "ZCP-DEMO", provider: "stripe", amount: 1500, currency: "BDT",
  status: "pending", createdAt: "2026-12-26T09:32:00Z", expiresAt: "2026-12-26T10:17:00Z", verifiedAt: null, paidAt: null, requiresReview: false });
const receipt = { receiptNumber: "ZC-DEMO", paidAt: "2026-12-26T09:40:00Z", currency: "BDT" as const, amount: 1500, listingTitle: "DEMO — Shoes", sellerName: "Demo" };
test("checkout destinations require exact HTTPS gateway origin", () => {
  assert.ok(safeCheckoutUrl("stripe", "https://checkout.stripe.com/c/pay/test#fragment"));
  assert.ok(safeCheckoutUrl("sslcommerz", "https://sandbox.sslcommerz.com/gwprocess/v4/gw.php"));
  for (const url of ["https://checkout.stripe.com.evil.test/c", "https://checkout.stripe.com@evil.test/c", "http://checkout.stripe.com/c", "https://user@checkout.stripe.com/c", "javascript:alert(1)", "https://checkout.stripe.com:999/c"]) assert.equal(safeCheckoutUrl("stripe", url), null);
  assert.equal(safeCheckoutUrl("sslcommerz", "https://securepay.sslcommerz.com/gw"), null);
  assert.equal(safeCheckoutUrl("sslcommerz", "https://sandbox.sslcommerz.com/gw#x"), null);
});
test("only sandbox demo pending orders can initiate, with Stripe-only safe resume", () => {
  assert.equal(canStartPayment(order, null, true), true);
  assert.equal(canStartPayment(order, null, false), false);
  assert.equal(canStartPayment({ ...order, status: "cancelled" }, null, true), false);
  assert.equal(canStartPayment({ ...order, paymentStatus: "paid" }, null, true), false);
  assert.equal(canStartPayment({ ...order, reservationExpired: true }, null, true), false);
  assert.equal(canStartPayment({ ...order, listingSnapshot: {...order.listingSnapshot, title: "Real shoe"} }, null, true), false);
  assert.equal(canStartPayment(order, payment, true), true);
  assert.equal(canStartPayment(order, { ...payment, provider: "sslcommerz" }, true), false);
  assert.equal(canStartPayment(order, { ...payment, requiresReview: true }, true), false);
  assert.equal(providerLabel("sslcommerz"), "SSLCOMMERZ");
});
test("login return allows only the intended internal result route", () => {
  assert.equal(safeReturnTo("/payment/" + id + "/result"), "/payment/" + id + "/result");
  assert.equal(safeReturnTo("/payments"), "/payments");
  assert.equal(safeReturnTo("/dashboard/seller/sales/" + id), "/dashboard/seller/sales/" + id);
  assert.equal(safeReturnTo("//evil.test"), "/account");
  assert.equal(safeReturnTo("/payment/invalid/result"), "/account");
});
test("review eligibility needs paid delivered status; receipt content is clearly sandbox", () => {
  assert.equal(canReview(order), false);
  assert.equal(canReview({ ...order, status: "delivered", paymentStatus: "paid" }), true);
  assert.equal(canReview({ ...order, status: "delivered", paymentStatus: "paid", refundPending: true }), false);
  assert.equal(reviewInputSchema.safeParse({ orderId: id, rating: 6, comment: "Test" }).success, false);
  assert.equal(reviewInputSchema.safeParse({ orderId: id, rating: 5, comment: "<script>" }).success, false);
  assert.match(receiptText(receipt), /SANDBOX DEMONSTRATION RECEIPT/);
  assert.match(receiptText(receipt), /BDT 1500\.00/);
});
test("mock payment lifecycle API requests are authenticated and do not supply amount or paid state", async () => {
  const original = globalThis.fetch;
  const seen: string[] = [];
  const review = { id: "d".repeat(24), orderId: id, rating: 5, comment: "Test review", isRemoved: false, createdAt: "2026-12-26T10:00:00Z" };
  const json = (data: unknown, extra = {}) => new Response(JSON.stringify({ success: true, data, ...extra }));
  try {
    globalThis.fetch = async (url, options) => {
      const u = new URL(String(url)), method = options?.method ?? "GET";
      if (u.pathname === "/api/auth/token") { assert.equal(options?.credentials, "include"); return new Response(JSON.stringify({ token: "header.payload.signature" })); }
      assert.equal(new Headers(options?.headers).get("Authorization"), "Bearer header.payload.signature");
      seen.push(method + " " + u.pathname);
      if (u.pathname.endsWith("/status")) return json(payment);
      if (u.pathname.endsWith("/initiate")) { assert.deepEqual(JSON.parse(String(options?.body)), { method: "stripe" }); return json(payment, { checkoutUrl: "https://checkout.stripe.com/c/test" }); }
      if (u.pathname.endsWith("/reconcile") || u.pathname.endsWith("/cancel")) { assert.deepEqual(JSON.parse(String(options?.body)), {}); return json({ ...payment, status: "pending" }, { outcome: "pending" }); }
      if (u.pathname.endsWith("/payments/me")) return json([payment], { meta: { page: 1, limit: 12, total: 1, totalPages: 1 } });
      if (u.pathname.endsWith("/receipt")) return json(receipt);
      if (u.pathname.endsWith("/seller/sales")) return json([{ ...order, status: "confirmed", paymentStatus: "paid" }], { meta: { page: 1, limit: 12, total: 1, totalPages: 1 } });
      if (u.pathname.endsWith("/ship")) { assert.equal(method, "PATCH"); assert.equal(options?.body, "{}"); return json({ ...order, status: "shipped", paymentStatus: "paid" }); }
      if (u.pathname.endsWith("/deliver")) { assert.equal(method, "PATCH"); assert.equal(options?.body, "{}"); return json({ ...order, status: "delivered", paymentStatus: "paid" }); }
      if (u.pathname.includes("/reviews/order/")) return json({ eligible: true, review: null });
      if (u.pathname.endsWith("/reviews")) { assert.deepEqual(JSON.parse(String(options?.body)), { orderId: id, rating: 5, comment: "Test review" }); return json(review); }
      throw new Error("Unexpected endpoint");
    };
    assert.equal((await getPaymentStatus(id))?.status, "pending");
    assert.equal((await initiatePayment(id, "stripe")).checkoutUrl, "https://checkout.stripe.com/c/test");
    assert.equal((await reconcilePayment(id)).outcome, "pending");
    assert.equal((await reconcilePayment(id, "cancel")).outcome, "pending");
    assert.equal((await getPayments(1)).data.length, 1);
    assert.equal((await getReceipt(id)).amount, 1500);
    assert.equal((await getSellerSales(1)).data[0].status, "confirmed");
    assert.equal((await shipOrder(id)).status, "shipped");
    assert.equal((await confirmDelivery(id)).status, "delivered");
    assert.equal((await getOrderReview(id)).eligible, true);
    assert.equal((await createReview(id, 5, "Test review")).rating, 5);
    assert.deepEqual(seen, [
      "GET /api/v1/payments/" + id + "/status", "POST /api/v1/payments/" + id + "/initiate",
      "POST /api/v1/payments/" + id + "/reconcile", "POST /api/v1/payments/" + id + "/cancel",
      "GET /api/v1/payments/me", "GET /api/v1/orders/" + id + "/receipt", "GET /api/v1/seller/sales", "PATCH /api/v1/seller/sales/" + id + "/ship", "PATCH /api/v1/orders/" + id + "/deliver",
      "GET /api/v1/reviews/order/" + id, "POST /api/v1/reviews",
    ]);
  } finally { globalThis.fetch = original; }
});
test("reject a gateway response for another order or unexpected URL", async () => {
  const original = globalThis.fetch;
  const token = () => new Response(JSON.stringify({ token: "header.payload.signature" }));
  try {
    globalThis.fetch = async (url) => String(url).endsWith("/token") ? token() : new Response(JSON.stringify({ success: true, data: { ...payment, orderId: listingId }, checkoutUrl: null }));
    await assert.rejects(initiatePayment(id, "stripe"), /Unexpected payment response/);
    globalThis.fetch = async (url) => String(url).endsWith("/token") ? token() : new Response(JSON.stringify({ success: true, data: payment, checkoutUrl: "https://evil.test" }));
    await assert.rejects(initiatePayment(id, "stripe"), /Untrusted checkout destination/);
  } finally { globalThis.fetch = original; }
});
