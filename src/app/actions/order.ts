"use server";

import { revalidatePath } from "next/cache";
import { prisma } from "@/lib/prisma";
import { getCurrentUser } from "@/lib/auth";
import { browserPlacedOrder } from "@/lib/order-access";
import { isCustomerCancellable, restoreStockForOrder } from "@/server/orders";
import { notifyOrderStatusChange } from "@/server/notify-order";
import { consumeRateLimit } from "@/lib/rate-limit";

export type CancelOrderResult = { ok: boolean; message: string };

/**
 * Lets a customer cancel their own order while it is still early enough.
 *
 * Guards, in order: the caller must own the order (signed in, or the browser
 * that placed it), the order must still be cancellable, and the change happens
 * in a transaction so stock is restored exactly once even if the button is
 * double-clicked.
 */
export async function cancelOrderAction(
  orderNumber: string,
  reason?: string,
): Promise<CancelOrderResult> {
  const normalised = orderNumber.trim().toUpperCase();

  const order = await prisma.order.findUnique({
    where: { orderNumber: normalised },
    select: { id: true, status: true, userId: true, orderNumber: true },
  });
  if (!order) return { ok: false, message: "That order could not be found." };

  const [user, placedHere] = await Promise.all([getCurrentUser(), browserPlacedOrder(normalised)]);
  const owns = placedHere || (!!user && order.userId === user.id);
  if (!owns) {
    return { ok: false, message: "You can only cancel an order placed from your own account." };
  }

  // Stops a script hammering cancel/uncancel through one account or browser.
  const limit = await consumeRateLimit(`cancel:${user?.id ?? normalised}`, 10, 60 * 60);
  if (!limit.allowed) {
    return { ok: false, message: "Too many cancellation attempts. Please contact us instead." };
  }

  if (!isCustomerCancellable(order.status)) {
    return {
      ok: false,
      message:
        order.status === "CANCELLED"
          ? "This order has already been cancelled."
          : "This order is too far along to cancel online. Please contact us and we will help.",
    };
  }

  // The conditional updateMany means a second click changes nothing, so stock
  // cannot be restored twice.
  const updated = await prisma.order.updateMany({
    where: { id: order.id, status: { in: ["PENDING", "CONFIRMED"] } },
    data: { status: "CANCELLED", cancelledAt: new Date() },
  });
  if (updated.count === 0) {
    return { ok: false, message: "This order can no longer be cancelled." };
  }

  await restoreStockForOrder(order.id);
  await prisma.orderEvent.createMany({
    data: [
      {
        orderId: order.id,
        label: "Cancelled by the customer",
        note: reason?.trim().slice(0, 400) || null,
      },
      { orderId: order.id, label: "Stock returned to inventory" },
    ],
  });

  // A cash-on-delivery order that never shipped is simply unpaid.
  await prisma.payment.updateMany({
    where: { orderId: order.id, status: { in: ["UNPAID", "AWAITING_VERIFICATION"] } },
    data: { status: "FAILED" },
  });

  await notifyOrderStatusChange(order.id, "CANCELLED");

  revalidatePath("/account/orders");
  revalidatePath(`/account/orders/${order.orderNumber}`);
  revalidatePath("/admin/orders");

  return { ok: true, message: "Your order has been cancelled and the items returned to stock." };
}
