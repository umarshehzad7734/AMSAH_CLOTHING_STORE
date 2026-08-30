/**
 * Payment method metadata shared between server and client.
 *
 * `requiresCredentials` marks the gateways that stay disabled until real
 * merchant credentials are supplied in the environment. Cash on Delivery and
 * Bank Transfer need none and work out of the box.
 */
import type { PaymentMethod } from "@/generated/prisma";

export const PAYMENT_METHOD_LABELS: Record<PaymentMethod, string> = {
  COD: "Cash on Delivery",
  BANK_TRANSFER: "Bank Transfer",
  JAZZCASH: "JazzCash",
  EASYPAISA: "Easypaisa",
  CARD: "Debit / Credit Card",
};

export const PAYMENT_METHOD_DESCRIPTIONS: Record<PaymentMethod, string> = {
  COD: "Pay the courier in cash when your order arrives.",
  BANK_TRANSFER: "Transfer to our bank account and send us the reference.",
  JAZZCASH: "Pay from your JazzCash mobile account.",
  EASYPAISA: "Pay from your Easypaisa mobile account.",
  CARD: "Pay securely with a debit or credit card.",
};
