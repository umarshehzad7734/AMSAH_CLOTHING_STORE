/**
 * ============================================================================
 * NOTIFICATIONS — the architecture, ready for a provider
 * ============================================================================
 *
 * The store knows exactly when it *should* tell a customer something: an order
 * was placed, its status changed, a password reset was requested. Those moments
 * are wired up. What is missing is a delivery provider, because sending email,
 * SMS or WhatsApp needs an account you have to create.
 *
 * Nothing here pretends to send. With no provider configured, every send is
 * recorded and reported as `skipped`, and the UI says plainly that no message
 * went out. Connecting Resend, Twilio or the WhatsApp Business API later means
 * writing one adapter and setting environment variables — no changes to the
 * order or auth code.
 */

export type NotificationChannel = "email" | "sms" | "whatsapp";

export type OrderNotificationKind =
  | "order.placed"
  | "order.confirmed"
  | "order.shipped"
  | "order.delivered"
  | "order.cancelled";

export type NotificationKind = OrderNotificationKind | "password.reset";

/** A message, already rendered, ready for whichever channel takes it. */
export type NotificationMessage = {
  kind: NotificationKind;
  channel: NotificationChannel;
  /** Email address, or phone number in international format. */
  to: string;
  subject: string;
  /** Plain text — every channel can carry it. */
  text: string;
  /** HTML body, used by email providers that support it. */
  html?: string;
};

export type SendResult =
  | { status: "sent"; providerId?: string }
  | { status: "skipped"; reason: string }
  | { status: "failed"; reason: string };

/**
 * What an adapter must implement. Keep adapters thin: render happens in
 * `templates.ts`, so a provider only has to deliver.
 */
export interface NotificationProvider {
  readonly name: string;
  readonly channels: readonly NotificationChannel[];
  /** Whether the provider has everything it needs to actually send. */
  isConfigured(): boolean;
  send(message: NotificationMessage): Promise<SendResult>;
}
