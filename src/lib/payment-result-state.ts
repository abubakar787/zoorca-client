import type { Order } from "@/lib/commerce-model";

type PaymentResultOrder = Pick<Order, "status" | "paymentStatus" | "refundPending">;
export type PaymentResultState = "success" | "refund-pending" | "refunded" | "cancelled" | "failed" | "checking";

// A URL redirect or client-side checkout event is never proof of payment.
export function paymentResultState(order: PaymentResultOrder): PaymentResultState {
  if (order.paymentStatus === "refunded" || order.status === "refunded") return "refunded";
  if (order.refundPending) return "refund-pending";
  if (order.status === "cancelled") return "cancelled";
  if (order.paymentStatus === "failed") return "failed";
  if (order.paymentStatus === "paid" && ["confirmed", "shipped", "delivered"].includes(order.status)) return "success";
  return "checking";
}
