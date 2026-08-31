import "server-only";
import { prisma } from "@/lib/prisma";
import { notifyOrder } from "@/lib/notifications";
import type { OrderNotificationKind } from "@/lib/notifications";
import type { OrderStatus } from "@/generated/prisma";

/** Which status changes are worth telling a customer about. */
const STATUS_NOTIFICATIONS: Partial<Record<OrderStatus, OrderNotificationKind>> = {
  CONFIRMED: "order.confirmed",
  SHIPPED: "order.shipped",
  DELIVERED: "order.delivered",
  CANCELLED: "order.cancelled",
};

/**
 * Notifies the customer that their order moved to a new status, and records
 * the outcome on the order's history so an admin can see whether anything was
 * actually sent.
 */
export async function notifyOrderStatusChange(orderId: string, status: OrderStatus) {
  const kind = STATUS_NOTIFICATIONS[status];
  if (!kind) return;

  const order = await prisma.order.findUnique({
    where: { id: orderId },
    select: {
      orderNumber: true,
      customerName: true,
      customerEmail: true,
      customerPhone: true,
      total: true,
      trackingNumber: true,
      courier: true,
      _count: { select: { items: true } },
    },
  });
  if (!order) return;

  const results = await notifyOrder(kind, {
    orderNumber: order.orderNumber,
    customerName: order.customerName,
    customerEmail: order.customerEmail,
    customerPhone: order.customerPhone,
    total: order.total,
    itemCount: order._count.items,
    trackingNumber: order.trackingNumber,
    courier: order.courier,
  });

  const sent = Object.entries(results)
    .filter(([, result]) => result.status === "sent")
    .map(([channel]) => channel);

  // Only record something when a message really went out, so the history does
  // not fill up with "nothing was sent" noise on every status change.
  if (sent.length > 0) {
    await prisma.orderEvent.create({
      data: {
        orderId,
        label: `Customer notified by ${sent.join(" and ")}`,
      },
    });
  }
}
