import "server-only";
import { providerFor } from "@/lib/notifications/providers";
import {
  renderOrderNotification,
  renderPasswordReset,
  type OrderNotificationData,
} from "@/lib/notifications/templates";
import type {
  NotificationChannel,
  OrderNotificationKind,
  SendResult,
} from "@/lib/notifications/types";

export type {
  NotificationChannel,
  NotificationKind,
  OrderNotificationKind,
} from "@/lib/notifications/types";
export { configuredChannels } from "@/lib/notifications/providers";

/**
 * Sends one notification.
 *
 * Never throws: a notification failing must not roll back an order that has
 * already been paid for or reduced stock. The result says what happened, and
 * callers that care can log it.
 */
async function deliver(
  message: Parameters<ReturnType<typeof providerFor>["send"]>[0],
): Promise<SendResult> {
  try {
    return await providerFor(message.channel).send(message);
  } catch (error) {
    return {
      status: "failed",
      reason: error instanceof Error ? error.message : "Unknown notification error.",
    };
  }
}

/**
 * Tells a customer about their order, on every channel that is configured.
 *
 * Today no channel is configured, so this records the intent and returns
 * `skipped` — it does not pretend a message was sent.
 */
export async function notifyOrder(
  kind: OrderNotificationKind,
  data: OrderNotificationData,
  channels: NotificationChannel[] = ["email"],
): Promise<Record<string, SendResult>> {
  const results: Record<string, SendResult> = {};

  for (const channel of channels) {
    if (channel !== "email" && !data.customerPhone) continue;
    results[channel] = await deliver(renderOrderNotification(kind, channel, data));
  }

  return results;
}

/** Emails a password reset link, when an email provider is configured. */
export async function notifyPasswordReset(email: string, resetUrl: string): Promise<SendResult> {
  return deliver(renderPasswordReset(email, resetUrl));
}
