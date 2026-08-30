import "server-only";
import { prisma } from "@/lib/prisma";
import { getCurrentUser, ensureGuestId, getGuestId } from "@/lib/auth";
import { commerceConfig } from "@/config/site";
import { effectivePrice } from "@/lib/utils";

export type CartLine = {
  itemId: string;
  variantId: string;
  productId: string;
  name: string;
  slug: string;
  image: string;
  imageAlt: string;
  size: string;
  color: string;
  colorHex: string;
  sku: string;
  /** Unit price actually charged, in whole PKR. */
  unitPrice: number;
  /** List price, shown struck through when the item is on sale. */
  listPrice: number;
  quantity: number;
  lineTotal: number;
  stock: number;
  /** True when the requested quantity exceeds what is left in stock. */
  exceedsStock: boolean;
};

export type CartSummary = {
  id: string | null;
  lines: CartLine[];
  itemCount: number;
  subtotal: number;
  shipping: number;
  /** Amount still to spend to qualify for free shipping; 0 once qualified. */
  freeShippingRemaining: number;
  total: number;
  hasStockIssues: boolean;
};

const cartInclude = {
  items: {
    orderBy: { createdAt: "asc" },
    include: {
      variant: {
        include: {
          product: {
            select: {
              id: true,
              name: true,
              slug: true,
              price: true,
              salePrice: true,
              status: true,
              images: { select: { url: true, alt: true }, orderBy: { position: "asc" }, take: 1 },
            },
          },
        },
      },
    },
  },
} as const;

const EMPTY_CART: CartSummary = {
  id: null,
  lines: [],
  itemCount: 0,
  subtotal: 0,
  shipping: 0,
  freeShippingRemaining: commerceConfig.freeShippingThreshold,
  total: 0,
  hasStockIssues: false,
};

/** Shipping fee for a given post-discount subtotal. */
export function calculateShipping(subtotalAfterDiscount: number): number {
  if (subtotalAfterDiscount <= 0) return 0;
  return subtotalAfterDiscount >= commerceConfig.freeShippingThreshold
    ? 0
    : commerceConfig.shippingFlatRate;
}

type CartWithItems = NonNullable<
  Awaited<ReturnType<typeof prisma.cart.findFirst<{ include: typeof cartInclude }>>>
>;

function summarise(cart: CartWithItems | null): CartSummary {
  if (!cart) return EMPTY_CART;

  const lines: CartLine[] = cart.items
    // A product archived after it was added should not linger in the cart.
    .filter((item) => item.variant.product.status === "ACTIVE")
    .map((item) => {
      const { variant } = item;
      const { product } = variant;
      const unitPrice =
        effectivePrice(product.price, product.salePrice) + variant.priceDiff;
      const quantity = item.quantity;
      return {
        itemId: item.id,
        variantId: variant.id,
        productId: product.id,
        name: product.name,
        slug: product.slug,
        image: product.images[0]?.url ?? "/banners/og-default.svg",
        imageAlt: product.images[0]?.alt ?? product.name,
        size: variant.size,
        color: variant.color,
        colorHex: variant.colorHex,
        sku: variant.sku,
        unitPrice,
        listPrice: product.price + variant.priceDiff,
        quantity,
        lineTotal: unitPrice * quantity,
        stock: variant.stock,
        exceedsStock: quantity > variant.stock,
      };
    });

  const subtotal = lines.reduce((sum, line) => sum + line.lineTotal, 0);
  const shipping = calculateShipping(subtotal);

  return {
    id: cart.id,
    lines,
    itemCount: lines.reduce((sum, line) => sum + line.quantity, 0),
    subtotal,
    shipping,
    freeShippingRemaining: Math.max(0, commerceConfig.freeShippingThreshold - subtotal),
    total: subtotal + shipping,
    hasStockIssues: lines.some((line) => line.exceedsStock),
  };
}

/**
 * Reads the current cart without creating one. Safe to call from Server
 * Components, which are not allowed to write cookies.
 */
export async function getCart(): Promise<CartSummary> {
  const user = await getCurrentUser();

  if (user) {
    const cart = await prisma.cart.findFirst({
      where: { userId: user.id },
      include: cartInclude,
      orderBy: { updatedAt: "desc" },
    });
    return summarise(cart);
  }

  const guestId = await getGuestId();
  if (!guestId) return EMPTY_CART;

  const cart = await prisma.cart.findUnique({
    where: { sessionId: guestId },
    include: cartInclude,
  });
  return summarise(cart);
}

/**
 * Reads or creates the cart for the current visitor. Only callable from a
 * Server Action or Route Handler because it may set the guest cookie.
 */
export async function getOrCreateCart(): Promise<{ id: string }> {
  const user = await getCurrentUser();

  if (user) {
    const existing = await prisma.cart.findFirst({
      where: { userId: user.id },
      orderBy: { updatedAt: "desc" },
      select: { id: true },
    });
    if (existing) return existing;
    return prisma.cart.create({ data: { userId: user.id }, select: { id: true } });
  }

  const guestId = await ensureGuestId();
  const existing = await prisma.cart.findUnique({
    where: { sessionId: guestId },
    select: { id: true },
  });
  if (existing) return existing;
  return prisma.cart.create({ data: { sessionId: guestId }, select: { id: true } });
}

/**
 * Moves an anonymous cart into the user's cart after sign-in or registration,
 * summing quantities for variants that appear in both and respecting stock.
 */
export async function mergeGuestCart(userId: string, guestId: string | null) {
  if (!guestId) return;

  const guestCart = await prisma.cart.findUnique({
    where: { sessionId: guestId },
    include: { items: true },
  });
  if (!guestCart || guestCart.items.length === 0) {
    if (guestCart) await prisma.cart.delete({ where: { id: guestCart.id } });
    return;
  }

  const userCart =
    (await prisma.cart.findFirst({ where: { userId }, orderBy: { updatedAt: "desc" } })) ??
    (await prisma.cart.create({ data: { userId } }));

  const variantIds = guestCart.items.map((i) => i.variantId);
  const variants = await prisma.productVariant.findMany({
    where: { id: { in: variantIds } },
    select: { id: true, stock: true },
  });
  const stockByVariant = new Map(variants.map((v) => [v.id, v.stock]));

  for (const item of guestCart.items) {
    const stock = stockByVariant.get(item.variantId) ?? 0;
    if (stock <= 0) continue;

    const existing = await prisma.cartItem.findUnique({
      where: { cartId_variantId: { cartId: userCart.id, variantId: item.variantId } },
    });

    const desired = (existing?.quantity ?? 0) + item.quantity;
    const quantity = Math.min(desired, stock, commerceConfig.maxQuantityPerItem);

    if (existing) {
      await prisma.cartItem.update({ where: { id: existing.id }, data: { quantity } });
    } else {
      await prisma.cartItem.create({
        data: { cartId: userCart.id, variantId: item.variantId, quantity },
      });
    }
  }

  await prisma.cart.delete({ where: { id: guestCart.id } });
}

/** Number of units in the cart — used by the header badge. */
export async function getCartCount(): Promise<number> {
  const cart = await getCart();
  return cart.itemCount;
}
