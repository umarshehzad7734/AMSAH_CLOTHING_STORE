import type {
  NotificationMessage,
  OrderNotificationKind,
} from "@/lib/notifications/types";
import { commerceConfig, siteConfig } from "@/config/site";

/** The facts a message needs about an order. */
export type OrderNotificationData = {
  orderNumber: string;
  customerName: string;
  customerEmail: string;
  customerPhone: string;
  total: number;
  itemCount: number;
  trackingNumber?: string | null;
  courier?: string | null;
};

const money = (amount: number) =>
  `${commerceConfig.currencySymbol} ${Math.round(amount).toLocaleString("en-PK")}`;

const trackUrl = (orderNumber: string) =>
  `${siteConfig.url}/track-order?order=${encodeURIComponent(orderNumber)}`;

/** Minimal, robust HTML — email clients are unforgiving of anything clever. */
function wrapHtml(heading: string, paragraphs: string[], ctaLabel?: string, ctaHref?: string) {
  const body = paragraphs.map((p) => `<p style="margin:0 0 14px;">${p}</p>`).join("");
  const cta =
    ctaLabel && ctaHref
      ? `<p style="margin:24px 0 0;"><a href="${ctaHref}" style="background:#332B28;color:#F8F5F0;padding:12px 24px;text-decoration:none;display:inline-block;font-size:12px;letter-spacing:.1em;text-transform:uppercase;">${ctaLabel}</a></p>`
      : "";

  return `<!doctype html>
<html><body style="margin:0;padding:24px;background:#F8F5F0;font-family:Helvetica,Arial,sans-serif;color:#332B28;">
  <table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="max-width:560px;margin:0 auto;background:#FFFFFF;border:1px solid #D8CEC2;">
    <tr><td style="padding:28px;">
      <p style="margin:0 0 20px;font-size:20px;letter-spacing:.3em;">AMSAH</p>
      <h1 style="margin:0 0 16px;font-size:22px;font-weight:500;">${heading}</h1>
      <div style="font-size:14px;line-height:1.6;color:#5B5551;">${body}${cta}</div>
    </td></tr>
    <tr><td style="padding:16px 28px;border-top:1px solid #D8CEC2;font-size:12px;color:#857E79;">
      ${siteConfig.fullName}
    </td></tr>
  </table>
</body></html>`;
}

const ORDER_COPY: Record<
  OrderNotificationKind,
  (data: OrderNotificationData) => { subject: string; heading: string; lines: string[] }
> = {
  "order.placed": (d) => ({
    subject: `Your AMSAH order ${d.orderNumber}`,
    heading: `Thank you, ${d.customerName.split(" ")[0]}`,
    lines: [
      `We have received your order <strong>${d.orderNumber}</strong> for ${d.itemCount} item${d.itemCount === 1 ? "" : "s"}, totalling ${money(d.total)}.`,
      "We will confirm it shortly and let you know when it is on its way.",
    ],
  }),
  "order.confirmed": (d) => ({
    subject: `Order ${d.orderNumber} confirmed`,
    heading: "Your order is confirmed",
    lines: [
      `Order <strong>${d.orderNumber}</strong> has been confirmed and is being prepared.`,
      `Delivery usually takes ${commerceConfig.estimatedDeliveryDays.min}–${commerceConfig.estimatedDeliveryDays.max} working days once dispatched.`,
    ],
  }),
  "order.shipped": (d) => ({
    subject: `Order ${d.orderNumber} is on its way`,
    heading: "Your order has been dispatched",
    lines: [
      `Order <strong>${d.orderNumber}</strong> is with our courier.`,
      d.trackingNumber
        ? `Tracking number: <strong>${d.trackingNumber}</strong>${d.courier ? ` (${d.courier})` : ""}.`
        : "We will share tracking details as soon as we have them.",
    ],
  }),
  "order.delivered": (d) => ({
    subject: `Order ${d.orderNumber} delivered`,
    heading: "Your order has arrived",
    lines: [
      `Order <strong>${d.orderNumber}</strong> has been delivered. We hope you love it.`,
      "If anything is not right, you have seven days to arrange an exchange.",
    ],
  }),
  "order.cancelled": (d) => ({
    subject: `Order ${d.orderNumber} cancelled`,
    heading: "Your order has been cancelled",
    lines: [
      `Order <strong>${d.orderNumber}</strong> has been cancelled and the items returned to stock.`,
      "If this was not what you expected, please get in touch.",
    ],
  }),
};

export function renderOrderNotification(
  kind: OrderNotificationKind,
  channel: "email" | "sms" | "whatsapp",
  data: OrderNotificationData,
): NotificationMessage {
  const { subject, heading, lines } = ORDER_COPY[kind](data);
  const plain = lines.map((line) => line.replace(/<[^>]+>/g, "")).join("\n\n");

  if (channel === "email") {
    return {
      kind,
      channel,
      to: data.customerEmail,
      subject,
      text: `${plain}\n\nTrack your order: ${trackUrl(data.orderNumber)}`,
      html: wrapHtml(heading, lines, "Track your order", trackUrl(data.orderNumber)),
    };
  }

  // SMS and WhatsApp: short, no markup, one link.
  return {
    kind,
    channel,
    to: data.customerPhone,
    subject,
    text: `${siteConfig.name}: ${plain.split("\n\n")[0]} Track: ${trackUrl(data.orderNumber)}`,
  };
}

export function renderPasswordReset(email: string, resetUrl: string): NotificationMessage {
  const lines = [
    "We received a request to reset your AMSAH password.",
    "This link expires in one hour. If you did not ask for it, you can ignore this message — your password will not change.",
  ];

  return {
    kind: "password.reset",
    channel: "email",
    to: email,
    subject: "Reset your AMSAH password",
    text: `${lines.join("\n\n")}\n\nReset your password: ${resetUrl}`,
    html: wrapHtml("Reset your password", lines, "Choose a new password", resetUrl),
  };
}
