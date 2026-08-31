import "server-only";
import type {
  NotificationChannel,
  NotificationMessage,
  NotificationProvider,
  SendResult,
} from "@/lib/notifications/types";

/**
 * The default provider: it does not send anything.
 *
 * It exists so the rest of the application can call `notify()` unconditionally.
 * Every send returns `skipped` with the reason, which is what the UI reports —
 * so nothing ever claims a message went out when it did not.
 */
export const noopProvider: NotificationProvider = {
  name: "none",
  channels: ["email", "sms", "whatsapp"],
  isConfigured: () => false,
  async send(message: NotificationMessage): Promise<SendResult> {
    if (process.env.NODE_ENV === "development") {
      console.info(
        `[notifications] would send ${message.kind} via ${message.channel} to ${message.to}: ${message.subject}`,
      );
    }
    return {
      status: "skipped",
      reason: "No notification provider is configured. See docs/SETUP.md.",
    };
  },
};

/**
 * Email via Resend.
 *
 * ⚠️ NOT ACTIVE until RESEND_API_KEY and NOTIFICATION_FROM_EMAIL are set.
 *
 * To turn it on:
 *   1. Create an account at resend.com and verify your sending domain.
 *   2. Put the API key in RESEND_API_KEY and a verified sender address in
 *      NOTIFICATION_FROM_EMAIL (for example "AMSAH <orders@amsah.pk>").
 *
 * No extra package is needed — this posts to the REST API directly.
 */
export const resendProvider: NotificationProvider = {
  name: "resend",
  channels: ["email"],
  isConfigured: () =>
    !!process.env.RESEND_API_KEY?.trim() && !!process.env.NOTIFICATION_FROM_EMAIL?.trim(),

  async send(message: NotificationMessage): Promise<SendResult> {
    if (!resendProvider.isConfigured()) {
      return { status: "skipped", reason: "Resend is not configured." };
    }
    if (message.channel !== "email") {
      return { status: "skipped", reason: "Resend only handles email." };
    }

    try {
      const response = await fetch("https://api.resend.com/emails", {
        method: "POST",
        headers: {
          Authorization: `Bearer ${process.env.RESEND_API_KEY}`,
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          from: process.env.NOTIFICATION_FROM_EMAIL,
          to: [message.to],
          subject: message.subject,
          text: message.text,
          ...(message.html ? { html: message.html } : {}),
        }),
      });

      if (!response.ok) {
        const detail = await response.text().catch(() => "");
        return {
          status: "failed",
          reason: `Resend responded ${response.status}${detail ? `: ${detail.slice(0, 200)}` : ""}`,
        };
      }

      const data = (await response.json().catch(() => ({}))) as { id?: string };
      return { status: "sent", providerId: data.id };
    } catch (error) {
      return {
        status: "failed",
        reason: error instanceof Error ? error.message : "Could not reach Resend.",
      };
    }
  },
};

/**
 * SMS and WhatsApp are not implemented.
 *
 * Both need an account (Twilio, or the WhatsApp Business API through a
 * provider) and, for WhatsApp, message templates approved by Meta. When you
 * have one, add an adapter next to `resendProvider` and list it below — the
 * templates and trigger points are already in place.
 */

/** Providers in priority order; the first configured one that handles the channel wins. */
const registry: NotificationProvider[] = [resendProvider];

export function providerFor(channel: NotificationChannel): NotificationProvider {
  return (
    registry.find((provider) => provider.channels.includes(channel) && provider.isConfigured()) ??
    noopProvider
  );
}

/** Which channels can actually deliver right now — surfaced in admin settings. */
export function configuredChannels(): NotificationChannel[] {
  const channels: NotificationChannel[] = ["email", "sms", "whatsapp"];
  return channels.filter((channel) => providerFor(channel) !== noopProvider);
}
