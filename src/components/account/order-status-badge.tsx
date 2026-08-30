import { Badge, type BadgeTone } from "@/components/ui/badge";
import type { OrderStatus, PaymentStatus } from "@/generated/prisma";

const orderTones: Record<OrderStatus, { tone: BadgeTone; label: string }> = {
  PENDING:    { tone: "warning", label: "Pending" },
  CONFIRMED:  { tone: "info",    label: "Confirmed" },
  PROCESSING: { tone: "info",    label: "Processing" },
  SHIPPED:    { tone: "info",    label: "Shipped" },
  DELIVERED:  { tone: "success", label: "Delivered" },
  CANCELLED:  { tone: "danger",  label: "Cancelled" },
  RETURNED:   { tone: "neutral", label: "Returned" },
};

const paymentTones: Record<PaymentStatus, { tone: BadgeTone; label: string }> = {
  UNPAID:                { tone: "neutral", label: "Unpaid" },
  AWAITING_VERIFICATION: { tone: "warning", label: "Awaiting verification" },
  PAID:                  { tone: "success", label: "Paid" },
  FAILED:                { tone: "danger",  label: "Payment failed" },
  REFUNDED:              { tone: "info",    label: "Refunded" },
};

export function OrderStatusBadge({ status }: { status: OrderStatus }) {
  const { tone, label } = orderTones[status];
  return <Badge tone={tone}>{label}</Badge>;
}

export function PaymentStatusBadge({ status }: { status: PaymentStatus }) {
  const { tone, label } = paymentTones[status];
  return <Badge tone={tone}>{label}</Badge>;
}

export const ORDER_STATUS_LABELS = Object.fromEntries(
  Object.entries(orderTones).map(([key, value]) => [key, value.label]),
) as Record<OrderStatus, string>;

export const PAYMENT_STATUS_LABELS = Object.fromEntries(
  Object.entries(paymentTones).map(([key, value]) => [key, value.label]),
) as Record<PaymentStatus, string>;
