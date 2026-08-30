"use server";

import { getCart } from "@/server/cart";
import { validateCoupon } from "@/server/coupons";

export type CouponCheckResult = {
  ok: boolean;
  message: string;
  code?: string;
  discount?: number;
};

/**
 * Previews a coupon against the customer's current cart. The real discount is
 * recalculated when the order is placed, so this is only a preview.
 */
export async function checkCouponAction(code: string): Promise<CouponCheckResult> {
  const cart = await getCart();
  if (cart.subtotal <= 0) {
    return { ok: false, message: "Add something to your bag before using a discount code." };
  }

  const result = await validateCoupon(code, cart.subtotal);
  if (!result.ok) return { ok: false, message: result.reason };

  return {
    ok: true,
    message: `“${result.coupon.code}” applied.`,
    code: result.coupon.code,
    discount: result.discount,
  };
}
