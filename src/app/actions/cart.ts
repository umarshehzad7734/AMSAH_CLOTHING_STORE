"use server";

import { revalidatePath } from "next/cache";
import { prisma } from "@/lib/prisma";
import { getOrCreateCart, getCart, type CartSummary } from "@/server/cart";
import { cartItemSchema } from "@/lib/validation";
import { commerceConfig } from "@/config/site";

export type CartActionResult = {
  ok: boolean;
  message?: string;
  cart: CartSummary;
};

function revalidateCartPages() {
  revalidatePath("/cart");
  revalidatePath("/checkout");
}

/**
 * Adds a variant to the cart. Stock is checked server-side — the browser is
 * never trusted to decide whether something is available.
 */
export async function addToCartAction(input: {
  variantId: string;
  quantity: number;
}): Promise<CartActionResult> {
  const parsed = cartItemSchema.safeParse(input);
  if (!parsed.success) {
    return { ok: false, message: parsed.error.issues[0]?.message ?? "Invalid request", cart: await getCart() };
  }
  const { variantId, quantity } = parsed.data;

  const variant = await prisma.productVariant.findUnique({
    where: { id: variantId },
    select: {
      id: true,
      stock: true,
      size: true,
      color: true,
      product: { select: { name: true, status: true } },
    },
  });

  if (!variant || variant.product.status !== "ACTIVE") {
    return { ok: false, message: "This product is no longer available.", cart: await getCart() };
  }
  if (variant.stock <= 0) {
    return { ok: false, message: "That size and colour is sold out.", cart: await getCart() };
  }

  const cart = await getOrCreateCart();
  const existing = await prisma.cartItem.findUnique({
    where: { cartId_variantId: { cartId: cart.id, variantId } },
  });

  const requested = (existing?.quantity ?? 0) + quantity;
  const allowed = Math.min(requested, variant.stock, commerceConfig.maxQuantityPerItem);

  if (existing) {
    await prisma.cartItem.update({ where: { id: existing.id }, data: { quantity: allowed } });
  } else {
    await prisma.cartItem.create({ data: { cartId: cart.id, variantId, quantity: allowed } });
  }

  await prisma.cart.update({ where: { id: cart.id }, data: { updatedAt: new Date() } });
  revalidateCartPages();

  const summary = await getCart();
  const capped = allowed < requested;
  return {
    ok: true,
    message: capped
      ? `Only ${allowed} left in ${variant.size} / ${variant.color} — we added what we could.`
      : `${variant.product.name} added to your bag.`,
    cart: summary,
  };
}

export async function updateCartItemAction(input: {
  itemId: string;
  quantity: number;
}): Promise<CartActionResult> {
  const quantity = Math.trunc(input.quantity);

  const item = await prisma.cartItem.findUnique({
    where: { id: input.itemId },
    include: { variant: { select: { stock: true } }, cart: { select: { id: true, userId: true, sessionId: true } } },
  });
  if (!item) return { ok: false, message: "That item is no longer in your bag.", cart: await getCart() };

  // Confirm the item belongs to the caller's own cart.
  const owned = await assertOwnsCart(item.cart.id);
  if (!owned) return { ok: false, message: "That item is not in your bag.", cart: await getCart() };

  if (quantity <= 0) {
    await prisma.cartItem.delete({ where: { id: item.id } });
    revalidateCartPages();
    return { ok: true, message: "Item removed.", cart: await getCart() };
  }

  const allowed = Math.min(quantity, item.variant.stock, commerceConfig.maxQuantityPerItem);
  if (allowed <= 0) {
    await prisma.cartItem.delete({ where: { id: item.id } });
    revalidateCartPages();
    return { ok: false, message: "That size and colour is now sold out.", cart: await getCart() };
  }

  await prisma.cartItem.update({ where: { id: item.id }, data: { quantity: allowed } });
  revalidateCartPages();

  return {
    ok: true,
    message: allowed < quantity ? `Only ${allowed} available.` : undefined,
    cart: await getCart(),
  };
}

export async function removeCartItemAction(itemId: string): Promise<CartActionResult> {
  const item = await prisma.cartItem.findUnique({
    where: { id: itemId },
    select: { id: true, cartId: true },
  });
  if (!item) return { ok: true, cart: await getCart() };

  const owned = await assertOwnsCart(item.cartId);
  if (!owned) return { ok: false, message: "That item is not in your bag.", cart: await getCart() };

  await prisma.cartItem.delete({ where: { id: item.id } });
  revalidateCartPages();
  return { ok: true, message: "Item removed from your bag.", cart: await getCart() };
}

export async function clearCartAction(): Promise<CartActionResult> {
  const summary = await getCart();
  if (summary.id) {
    const owned = await assertOwnsCart(summary.id);
    if (owned) await prisma.cartItem.deleteMany({ where: { cartId: summary.id } });
  }
  revalidateCartPages();
  return { ok: true, cart: await getCart() };
}

/** Re-reads the cart, used to hydrate the client after navigation. */
export async function refreshCartAction(): Promise<CartSummary> {
  return getCart();
}

/** A cart may only be mutated by the visitor it belongs to. */
async function assertOwnsCart(cartId: string): Promise<boolean> {
  const current = await getCart();
  return current.id === cartId;
}
