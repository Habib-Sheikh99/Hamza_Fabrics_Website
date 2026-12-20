import type { OrderStatus, PaymentMethod, PaymentStatus } from "@/types/database";

export const orderStatusLabels: Record<OrderStatus, string> = {
  pending: "Pending",
  confirmed: "Confirmed",
  processing: "Processing",
  shipped: "Shipped",
  delivered: "Delivered",
  cancelled: "Cancelled",
};

export const paymentStatusLabels: Record<PaymentStatus, string> = {
  pending: "Payment pending",
  awaiting_verification: "Awaiting verification",
  paid: "Paid",
  failed: "Payment failed",
  refunded: "Refunded",
  cancelled: "Cancelled",
};

export const paymentMethodLabels: Record<PaymentMethod, string> = {
  cod: "Cash on delivery",
  bank_transfer: "Bank transfer",
  online: "Online payment",
};

/** Muted badge colours for each status. */
export const statusTone: Record<string, string> = {
  pending: "bg-warning/15 text-warning",
  awaiting_verification: "bg-warning/15 text-warning",
  confirmed: "bg-accent/20 text-accent-dark",
  processing: "bg-accent/20 text-accent-dark",
  shipped: "bg-accent/20 text-accent-dark",
  delivered: "bg-success/15 text-success",
  paid: "bg-success/15 text-success",
  cancelled: "bg-danger/10 text-danger",
  failed: "bg-danger/10 text-danger",
  refunded: "bg-foreground/10 text-foreground/70",
};

export const ORDER_STATUSES = Object.keys(orderStatusLabels) as OrderStatus[];
export const PAYMENT_STATUSES = Object.keys(paymentStatusLabels) as PaymentStatus[];
