"use server";

import { revalidatePath } from "next/cache";
import { prisma } from "@/lib/prisma";
import { getCurrentUser } from "@/lib/auth";

export type WishlistActionResult = {
  ok: boolean;
  /** True when the product is on the wishlist after the action. */
  active: boolean;
  message?: string;
  /** Set when the visitor is not signed in, so the client can fall back to
   *  its local wishlist and prompt them to sign in. */
  requiresAuth?: boolean;
};

export async function toggleWishlistAction(productId: string): Promise<WishlistActionResult> {
  const user = await getCurrentUser();
  if (!user) {
    return {
      ok: false,
      active: false,
      requiresAuth: true,
      message: "Sign in to save this to your wishlist.",
    };
  }

  const product = await prisma.product.findFirst({
    where: { id: productId, status: "ACTIVE" },
    select: { id: true, name: true },
  });
  if (!product) return { ok: false, active: false, message: "This product is no longer available." };

  const existing = await prisma.wishlistItem.findUnique({
    where: { userId_productId: { userId: user.id, productId } },
  });

  if (existing) {
    await prisma.wishlistItem.delete({ where: { id: existing.id } });
    revalidatePath("/wishlist");
    return { ok: true, active: false, message: `${product.name} removed from your wishlist.` };
  }

  await prisma.wishlistItem.create({ data: { userId: user.id, productId } });
  revalidatePath("/wishlist");
  return { ok: true, active: true, message: `${product.name} saved to your wishlist.` };
}

export async function removeFromWishlistAction(productId: string) {
  const user = await getCurrentUser();
  if (!user) return { ok: false };
  await prisma.wishlistItem.deleteMany({ where: { userId: user.id, productId } });
  revalidatePath("/wishlist");
  return { ok: true };
}

/**
 * Merges a guest's locally-stored wishlist into their account. Called once
 * straight after sign-in or registration.
 */
export async function mergeLocalWishlistAction(productIds: string[]) {
  const user = await getCurrentUser();
  if (!user || productIds.length === 0) return { ok: false, merged: 0 };

  const valid = await prisma.product.findMany({
    where: { id: { in: productIds.slice(0, 100) }, status: "ACTIVE" },
    select: { id: true },
  });

  if (valid.length === 0) return { ok: true, merged: 0 };

  const result = await prisma.wishlistItem.createMany({
    data: valid.map((p) => ({ userId: user.id, productId: p.id })),
    skipDuplicates: true,
  });

  revalidatePath("/wishlist");
  return { ok: true, merged: result.count };
}
