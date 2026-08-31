/**
 * Checks that the notification layer is honest: with no provider configured it
 * reports "skipped" rather than claiming a message was sent, and templates
 * render correctly for each channel.
 *
 * Run with:  npm run check:notifications
 */
import { noopProvider, resendProvider, configuredChannels } from "@/lib/notifications/providers";
import { renderOrderNotification, renderPasswordReset } from "@/lib/notifications/templates";

const results: string[] = [];
const check = (name: string, ok: boolean, detail = "") =>
  results.push(`${ok ? "PASS" : "FAIL"}  ${name}${detail ? `  — ${detail}` : ""}`);

// With nothing configured, nothing claims to send.
delete process.env.RESEND_API_KEY;
delete process.env.NOTIFICATION_FROM_EMAIL;
check("No provider is configured by default", !resendProvider.isConfigured());
check("No channels report as sending", configuredChannels().length === 0);

const skipped = await noopProvider.send(
  renderPasswordReset("someone@example.com", "https://example.com/reset?token=x"),
);
check("A send with no provider is reported as skipped", skipped.status === "skipped", skipped.status);

// Half-configured must not count as configured.
process.env.RESEND_API_KEY = "re_dummy";
check("An API key alone is not enough", !resendProvider.isConfigured());
process.env.NOTIFICATION_FROM_EMAIL = "AMSAH <orders@example.com>";
check("Key plus sender counts as configured", resendProvider.isConfigured());
check("Email then reports as a sending channel", configuredChannels().includes("email"));

// Templates render for every channel without leaking markup into plain text.
const email = renderOrderNotification("order.shipped", "email", {
  orderNumber: "AMS-TEST1234",
  customerName: "Test Customer",
  customerEmail: "test@example.com",
  customerPhone: "+923001234567",
  total: 5400,
  itemCount: 2,
  trackingNumber: "TRK-9",
  courier: "TCS",
});
check("Email template has a subject and HTML", !!email.subject && !!email.html);
check("Email plain text carries the tracking number", email.text.includes("TRK-9"));
check("Email plain text has no HTML tags", !/<[a-z][^>]*>/i.test(email.text));
check("Email is addressed to the email address", email.to === "test@example.com");

const sms = renderOrderNotification("order.shipped", "sms", {
  orderNumber: "AMS-TEST1234",
  customerName: "Test Customer",
  customerEmail: "test@example.com",
  customerPhone: "+923001234567",
  total: 5400,
  itemCount: 2,
});
check("SMS is addressed to the phone number", sms.to === "+923001234567");
check("SMS has no HTML tags", !/<[a-z][^>]*>/i.test(sms.text));
check("SMS stays short", sms.text.length < 320, `${sms.text.length} chars`);

console.log(results.join("\n"));
const failures = results.filter((r) => r.startsWith("FAIL")).length;
console.log(`\n${results.length - failures}/${results.length} checks passed`);
process.exit(failures > 0 ? 1 : 0);
