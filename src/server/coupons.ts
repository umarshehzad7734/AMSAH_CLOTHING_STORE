import "server-only";
import { prisma } from "@/lib/prisma";
import type { Coupon } from "@/generated/prisma";

export type CouponResult =
  | { ok: true; coupon: Coupon; discount: number }
  | { ok: false; reason: string };

/**
 * Validates a coupon against a subtotal, entirely on the server. The browser
 * never gets to tell us what a discount is worth.
 */
export async function validateCoupon(code: string, subtotal: number): Promise<CouponResult> {
  const trimmed = code.trim().toUpperCase();
  if (!trimmed) return { ok: false, reason: "Enter a discount code." };

  const coupon = await prisma.coupon.findUnique({ where: { code: trimmed } });
  if (!coupon) return { ok: false, reason: "That discount code is not recognised." };
  if (!coupon.isActive) return { ok: false, reason: "That discount code is no longer active." };

  const now = new Date();
  if (coupon.startsAt && coupon.startsAt > now) {
    return { ok: false, reason: "That discount code is not active yet." };
  }
  if (coupon.expiresAt && coupon.expiresAt < now) {
    return { ok: false, reason: "That discount code has expired." };
  }
  if (coupon.usageLimit !== null && coupon.usageCount >= coupon.usageLimit) {
    return { ok: false, reason: "That discount code has been fully redeemed." };
  }
  if (subtotal < coupon.minOrder) {
    return {
      ok: false,
      reason: `This code needs a minimum order of Rs. ${coupon.minOrder.toLocaleString("en-PK")}.`,
    };
  }

  return { ok: true, coupon, discount: calculateDiscount(coupon, subtotal) };
}

/** Discount in whole PKR, never more than the subtotal itself. */
export function calculateDiscount(coupon: Coupon, subtotal: number): number {
  let discount =
    coupon.type === "PERCENTAGE"
      ? Math.floor((subtotal * coupon.value) / 100)
      : coupon.value;

  if (coupon.maxDiscount !== null) discount = Math.min(discount, coupon.maxDiscount);
  return Math.max(0, Math.min(discount, subtotal));
}
