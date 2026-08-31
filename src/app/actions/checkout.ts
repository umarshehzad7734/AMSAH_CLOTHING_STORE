"use server";

import { redirect } from "next/navigation";
import { revalidatePath } from "next/cache";
import { prisma } from "@/lib/prisma";
import { getCurrentUser } from "@/lib/auth";
import { getCart } from "@/server/cart";
import { placeOrder } from "@/server/orders";
import { checkoutSchema, fieldErrors } from "@/lib/validation";
import { echoValues, type FormState } from "@/lib/form-state";
import { initEasypaisaPayment, initJazzCashPayment } from "@/lib/payments";
import { rememberOrder } from "@/lib/order-access";
import { notifyOrder } from "@/lib/notifications";

/**
 * Places the order. Everything about money — prices, discount, shipping and
 * the total — is recalculated on the server from the database inside
 * `placeOrder`; the form only carries the customer's details and choices.
 */
export async function placeOrderAction(_prev: FormState, formData: FormData): Promise<FormState> {
  const values = echoValues(formData);

  const parsed = checkoutSchema.safeParse({
    customerName: formData.get("customerName"),
    customerEmail: formData.get("customerEmail"),
    customerPhone: formData.get("customerPhone"),
    line1: formData.get("line1"),
    line2: formData.get("line2") ?? "",
    city: formData.get("city"),
    province: formData.get("province"),
    postalCode: formData.get("postalCode") ?? "",
    notes: formData.get("notes") ?? "",
    paymentMethod: formData.get("paymentMethod"),
    couponCode: formData.get("couponCode") ?? "",
    saveAddress: formData.get("saveAddress") === "on",
  });

  if (!parsed.success) {
    return {
      ok: false,
      errors: fieldErrors(parsed.error),
      message: "Please check the highlighted fields.",
      values,
    };
  }

  const cart = await getCart();
  if (!cart.id || cart.lines.length === 0) {
    return { ok: false, message: "Your bag is empty.", values };
  }

  const user = await getCurrentUser();
  const data = parsed.data;

  const result = await placeOrder({
    userId: user?.id ?? null,
    cartId: cart.id,
    customerName: data.customerName,
    customerEmail: data.customerEmail,
    customerPhone: data.customerPhone,
    line1: data.line1,
    line2: data.line2 || undefined,
    city: data.city,
    province: data.province,
    postalCode: data.postalCode || undefined,
    notes: data.notes || undefined,
    paymentMethod: data.paymentMethod,
    couponCode: data.couponCode || undefined,
  });

  if (!result.ok) {
    return {
      ok: false,
      message: result.reason,
      errors: result.field ? { [result.field]: result.reason } : undefined,
      values,
    };
  }

  // Let this browser see the confirmation page for the order it just placed.
  await rememberOrder(result.orderNumber);

  // Tell the customer. With no provider configured this records the intent and
  // reports "skipped" — it never claims a message was sent.
  await notifyOrder("order.placed", {
    orderNumber: result.orderNumber,
    customerName: data.customerName,
    customerEmail: data.customerEmail,
    customerPhone: data.customerPhone,
    total: cart.total,
    itemCount: cart.itemCount,
  });

  // Save the address to the account for next time, if the customer asked.
  if (user && data.saveAddress) {
    try {
      const count = await prisma.address.count({ where: { userId: user.id } });
      await prisma.address.create({
        data: {
          userId: user.id,
          label: "Home",
          fullName: data.customerName,
          phone: data.customerPhone,
          line1: data.line1,
          line2: data.line2 || null,
          city: data.city,
          province: data.province,
          postalCode: data.postalCode || null,
          isDefault: count === 0,
        },
      });
    } catch {
      // Saving the address is a convenience — never fail the order for it.
    }
  }

  // Gateways stay inactive until real merchant credentials are configured.
  // The order exists either way, so nothing is lost if a gateway is not ready.
  if (data.paymentMethod === "JAZZCASH" || data.paymentMethod === "EASYPAISA") {
    const init =
      data.paymentMethod === "JAZZCASH"
        ? await initJazzCashPayment({
            orderNumber: result.orderNumber,
            amount: cart.total,
            customerEmail: data.customerEmail,
            customerPhone: data.customerPhone,
          })
        : await initEasypaisaPayment({
            orderNumber: result.orderNumber,
            amount: cart.total,
            customerEmail: data.customerEmail,
            customerPhone: data.customerPhone,
          });

    if (!init.ok) {
      await prisma.orderEvent.create({
        data: {
          order: { connect: { orderNumber: result.orderNumber } },
          label: "Online payment could not be started",
          note: init.reason,
        },
      });
    }
  }

  revalidatePath("/", "layout");
  redirect(`/order-confirmation/${result.orderNumber}`);
}
