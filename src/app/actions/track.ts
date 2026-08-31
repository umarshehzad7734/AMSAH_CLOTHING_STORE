"use server";

import { getOrderByNumber } from "@/server/orders";
import { fieldErrors, trackOrderSchema } from "@/lib/validation";
import { echoValues, type FormState } from "@/lib/form-state";
import type { OrderDetailData } from "@/components/account/order-detail";
import { isCustomerCancellable } from "@/server/orders";
import { getCurrentUser } from "@/lib/auth";
import { browserPlacedOrder } from "@/lib/order-access";

export type TrackState = FormState & { order?: OrderDetailData; canCancel?: boolean };

/**
 * Looks up an order by number AND email. Requiring both means an order number
 * on its own is not enough to read somebody else's delivery address.
 */
export async function trackOrderAction(_prev: TrackState, formData: FormData): Promise<TrackState> {
  const values = echoValues(formData);

  const parsed = trackOrderSchema.safeParse({
    orderNumber: formData.get("orderNumber"),
    email: formData.get("email"),
  });
  if (!parsed.success) return { ok: false, errors: fieldErrors(parsed.error), values };

  const order = await getOrderByNumber(parsed.data.orderNumber, parsed.data.email);

  if (!order) {
    return {
      ok: false,
      message:
        "We could not find an order with that number and email. Check both and try again.",
      values,
    };
  }

  // Cancelling from here is only offered to whoever actually placed the order.
  const [user, placedHere] = await Promise.all([
    getCurrentUser(),
    browserPlacedOrder(order.orderNumber),
  ]);
  const owns = placedHere || (!!user && order.userId === user.id);

  return {
    ok: true,
    order,
    canCancel: owns && isCustomerCancellable(order.status),
    values,
  };
}
