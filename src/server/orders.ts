import "server-only";
import { prisma } from "@/lib/prisma";
import { calculateShipping } from "@/server/cart";
import { calculateDiscount, validateCoupon } from "@/server/coupons";
import { initialPaymentStatus, isPaymentMethodAvailable } from "@/lib/payments";
import { generateOrderNumber } from "@/lib/utils";
import { effectivePrice } from "@/lib/utils";
import type { OrderStatus, PaymentMethod } from "@/generated/prisma";

export type PlaceOrderInput = {
  userId: string | null;
  cartId: string;
  customerName: string;
  customerEmail: string;
  customerPhone: string;
  line1: string;
  line2?: string;
  city: string;
  province: string;
  postalCode?: string;
  notes?: string;
  paymentMethod: PaymentMethod;
  couponCode?: string;
};

export type PlaceOrderResult =
  | { ok: true; orderNumber: string }
  | { ok: false; reason: string; field?: string };

/**
 * Creates an order from a cart.
 *
 * Every number is recomputed here from the database — prices, stock, shipping
 * and the discount. Nothing the browser sent about money is trusted. Stock is
 * decremented inside the same transaction that creates the order, with a
 * conditional update so two shoppers cannot buy the same last item.
 */
export async function placeOrder(input: PlaceOrderInput): Promise<PlaceOrderResult> {
  if (!isPaymentMethodAvailable(input.paymentMethod)) {
    return {
      ok: false,
      reason: "That payment method is not available. Please choose another one.",
      field: "paymentMethod",
    };
  }

  const cart = await prisma.cart.findUnique({
    where: { id: input.cartId },
    include: {
      items: {
        include: {
          variant: {
            include: {
              product: {
                select: {
                  id: true, name: true, slug: true, price: true, salePrice: true, status: true,
                  images: { select: { url: true }, orderBy: { position: "asc" }, take: 1 },
                },
              },
            },
          },
        },
      },
    },
  });

  if (!cart || cart.items.length === 0) {
    return { ok: false, reason: "Your bag is empty." };
  }

  // --- Re-price and re-check stock from source of truth --------------------
  type OrderLine = {
    productId: string;
    variantId: string;
    productName: string;
    productSlug: string;
    imageUrl: string | null;
    size: string;
    color: string;
    sku: string;
    unitPrice: number;
    quantity: number;
    lineTotal: number;
  };
  const lines: OrderLine[] = [];
  for (const item of cart.items) {
    const { variant } = item;
    const { product } = variant;

    if (product.status !== "ACTIVE") {
      return { ok: false, reason: `“${product.name}” is no longer available. Please remove it from your bag.` };
    }
    if (item.quantity > variant.stock) {
      return {
        ok: false,
        reason:
          variant.stock === 0
            ? `“${product.name}” in ${variant.size} / ${variant.color} has sold out. Please remove it from your bag.`
            : `Only ${variant.stock} left of “${product.name}” in ${variant.size} / ${variant.color}. Please reduce the quantity.`,
      };
    }

    const unitPrice = effectivePrice(product.price, product.salePrice) + variant.priceDiff;
    lines.push({
      productId: product.id,
      variantId: variant.id,
      productName: product.name,
      productSlug: product.slug,
      imageUrl: product.images[0]?.url ?? null,
      size: variant.size,
      color: variant.color,
      sku: variant.sku,
      unitPrice,
      quantity: item.quantity,
      lineTotal: unitPrice * item.quantity,
    });
  }

  const subtotal = lines.reduce((sum, line) => sum + line.lineTotal, 0);

  // --- Coupon ---------------------------------------------------------------
  let couponId: string | null = null;
  let couponCode: string | null = null;
  let discountAmount = 0;

  if (input.couponCode?.trim()) {
    const result = await validateCoupon(input.couponCode, subtotal);
    if (!result.ok) return { ok: false, reason: result.reason, field: "couponCode" };
    couponId = result.coupon.id;
    couponCode = result.coupon.code;
    discountAmount = calculateDiscount(result.coupon, subtotal);
  }

  const shippingAmount = calculateShipping(subtotal - discountAmount);
  const total = subtotal - discountAmount + shippingAmount;

  // --- Persist --------------------------------------------------------------
  const orderNumber = await uniqueOrderNumber();

  try {
    await prisma.$transaction(async (tx) => {
      // Conditional decrement: the update only matches while enough stock
      // remains, so a concurrent order cannot oversell the same variant.
      for (const line of lines) {
        const updated = await tx.productVariant.updateMany({
          where: { id: line.variantId, stock: { gte: line.quantity } },
          data: { stock: { decrement: line.quantity } },
        });
        if (updated.count === 0) {
          throw new OutOfStockError(
            `“${line.productName}” in ${line.size} / ${line.color} sold out while you were checking out.`,
          );
        }
        await tx.product.update({
          where: { id: line.productId },
          data: { soldCount: { increment: line.quantity } },
        });
      }

      const order = await tx.order.create({
        data: {
          orderNumber,
          userId: input.userId,
          status: "PENDING",
          customerName: input.customerName,
          customerEmail: input.customerEmail,
          customerPhone: input.customerPhone,
          shippingLine1: input.line1,
          shippingLine2: input.line2 || null,
          shippingCity: input.city,
          shippingProvince: input.province,
          shippingPostalCode: input.postalCode || null,
          notes: input.notes || null,
          subtotal,
          shippingAmount,
          discountAmount,
          total,
          couponId,
          couponCode,
          items: { createMany: { data: lines } },
          events: {
            create: {
              label: "Order placed",
              note: `Payment method: ${input.paymentMethod.replace("_", " ").toLowerCase()}`,
            },
          },
        },
      });

      await tx.payment.create({
        data: {
          orderId: order.id,
          method: input.paymentMethod,
          status: initialPaymentStatus(input.paymentMethod),
          amount: total,
        },
      });

      if (couponId) {
        await tx.coupon.update({ where: { id: couponId }, data: { usageCount: { increment: 1 } } });
      }

      // The cart has become an order; empty it.
      await tx.cartItem.deleteMany({ where: { cartId: cart.id } });
    });
  } catch (error) {
    if (error instanceof OutOfStockError) return { ok: false, reason: error.message };
    console.error("Failed to place order", error);
    return {
      ok: false,
      reason: "We could not place your order just now. Please try again in a moment.",
    };
  }

  return { ok: true, orderNumber };
}

class OutOfStockError extends Error {}

/** Order numbers are random; retry on the vanishingly rare collision. */
async function uniqueOrderNumber(): Promise<string> {
  for (let attempt = 0; attempt < 5; attempt++) {
    const candidate = generateOrderNumber();
    const existing = await prisma.order.findUnique({
      where: { orderNumber: candidate },
      select: { id: true },
    });
    if (!existing) return candidate;
  }
  return `${generateOrderNumber()}-${Date.now().toString(36).toUpperCase().slice(-4)}`;
}

/** Looks up an order for the confirmation page and for order tracking. */
export async function getOrderByNumber(orderNumber: string, email?: string) {
  return prisma.order.findFirst({
    where: {
      orderNumber: orderNumber.trim().toUpperCase(),
      ...(email ? { customerEmail: email.trim().toLowerCase() } : {}),
    },
    include: { items: true, payment: true, events: { orderBy: { createdAt: "asc" } } },
  });
}

/** Restores stock when an order is cancelled, so inventory stays accurate. */
export async function restoreStockForOrder(orderId: string) {
  const items = await prisma.orderItem.findMany({
    where: { orderId, variantId: { not: null } },
    select: { variantId: true, quantity: true, productId: true },
  });

  await prisma.$transaction(
    items.flatMap((item) => [
      prisma.productVariant.update({
        where: { id: item.variantId! },
        data: { stock: { increment: item.quantity } },
      }),
      ...(item.productId
        ? [
            prisma.product.update({
              where: { id: item.productId },
              data: { soldCount: { decrement: item.quantity } },
            }),
          ]
        : []),
    ]),
  );
}

export const ORDER_STATUS_FLOW: OrderStatus[] = [
  "PENDING", "CONFIRMED", "PROCESSING", "SHIPPED", "DELIVERED",
];

/** Statuses a customer may still cancel from — once packed, it is too late. */
export const CUSTOMER_CANCELLABLE: OrderStatus[] = ["PENDING", "CONFIRMED"];

export function isCustomerCancellable(status: OrderStatus): boolean {
  return CUSTOMER_CANCELLABLE.includes(status);
}
