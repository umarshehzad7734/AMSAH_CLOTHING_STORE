import "server-only";
import { isPlaceholder, siteConfig } from "@/config/site";
import { PAYMENT_METHOD_DESCRIPTIONS, PAYMENT_METHOD_LABELS } from "@/lib/payments.shared";
import type { PaymentMethod } from "@/generated/prisma";

/**
 * ============================================================================
 * PAYMENT METHODS
 * ============================================================================
 *
 * Two levels of readiness, and the difference is deliberate:
 *
 *   FULLY WORKING, no credentials needed
 *     • COD           — the courier collects cash on delivery.
 *     • BANK_TRANSFER — the customer transfers manually and gives a reference;
 *                       an admin verifies it in the dashboard. This is only
 *                       offered once real bank details are configured.
 *
 *   STRUCTURE ONLY, disabled until real merchant credentials exist
 *     • JAZZCASH      — needs a JazzCash merchant account.
 *     • EASYPAISA     — needs an Easypaisa merchant account.
 *
 * The gateway integrations below are NOT connected to any live service. The
 * request-signing shape is in place, but until the environment variables are
 * filled in, `isGatewayConfigured` returns false and the option never appears
 * at checkout. Nothing here fabricates a transaction, a merchant account or a
 * payment confirmation.
 */

export type PaymentOption = {
  method: PaymentMethod;
  label: string;
  description: string;
  /** Whether the customer can actually choose it right now. */
  available: boolean;
  /** Explains to an admin why an option is unavailable. */
  unavailableReason?: string;
};

export function isJazzCashConfigured(): boolean {
  return (
    !!process.env.JAZZCASH_MERCHANT_ID &&
    !!process.env.JAZZCASH_PASSWORD &&
    !!process.env.JAZZCASH_INTEGRITY_SALT
  );
}

export function isEasypaisaConfigured(): boolean {
  return !!process.env.EASYPAISA_STORE_ID && !!process.env.EASYPAISA_HASH_KEY;
}

export function areBankDetailsConfigured(): boolean {
  return (
    !isPlaceholder(siteConfig.bank.name) &&
    !isPlaceholder(siteConfig.bank.accountTitle) &&
    !isPlaceholder(siteConfig.bank.accountNumber)
  );
}

/** The payment options a customer may choose from, in display order. */
export function getPaymentOptions(): PaymentOption[] {
  return [
    {
      method: "COD",
      label: PAYMENT_METHOD_LABELS.COD,
      description: PAYMENT_METHOD_DESCRIPTIONS.COD,
      available: true,
    },
    {
      method: "BANK_TRANSFER",
      label: PAYMENT_METHOD_LABELS.BANK_TRANSFER,
      description: PAYMENT_METHOD_DESCRIPTIONS.BANK_TRANSFER,
      available: areBankDetailsConfigured(),
      unavailableReason:
        "Add the shop's bank details to the environment (NEXT_PUBLIC_BANK_*) to offer this.",
    },
    {
      method: "JAZZCASH",
      label: PAYMENT_METHOD_LABELS.JAZZCASH,
      description: PAYMENT_METHOD_DESCRIPTIONS.JAZZCASH,
      available: isJazzCashConfigured(),
      unavailableReason:
        "Requires a JazzCash merchant account. Set JAZZCASH_MERCHANT_ID, JAZZCASH_PASSWORD and JAZZCASH_INTEGRITY_SALT.",
    },
    {
      method: "EASYPAISA",
      label: PAYMENT_METHOD_LABELS.EASYPAISA,
      description: PAYMENT_METHOD_DESCRIPTIONS.EASYPAISA,
      available: isEasypaisaConfigured(),
      unavailableReason:
        "Requires an Easypaisa merchant account. Set EASYPAISA_STORE_ID and EASYPAISA_HASH_KEY.",
    },
  ];
}

export function isPaymentMethodAvailable(method: PaymentMethod): boolean {
  return getPaymentOptions().some((option) => option.method === method && option.available);
}

/**
 * What happens to an order's payment record the moment it is created.
 * COD orders start UNPAID; bank transfers wait for an admin to verify the
 * reference; gateway payments would move to PAID only after a verified
 * server-to-server callback — never on the browser's say-so.
 */
export function initialPaymentStatus(method: PaymentMethod) {
  switch (method) {
    case "COD":
      return "UNPAID" as const;
    case "BANK_TRANSFER":
      return "AWAITING_VERIFICATION" as const;
    default:
      return "UNPAID" as const;
  }
}

/** Bank details shown on the confirmation page, or null when unconfigured. */
export function getBankTransferDetails() {
  if (!areBankDetailsConfigured()) return null;
  return {
    bankName: siteConfig.bank.name,
    accountTitle: siteConfig.bank.accountTitle,
    accountNumber: siteConfig.bank.accountNumber,
    iban: isPlaceholder(siteConfig.bank.iban) ? null : siteConfig.bank.iban,
  };
}

// ---------------------------------------------------------------------------
// Gateway integration points
// ---------------------------------------------------------------------------

export type GatewayInitResult =
  | { ok: true; redirectUrl: string; fields: Record<string, string> }
  | { ok: false; reason: string };

/**
 * Starts a JazzCash payment.
 *
 * ⚠️ NOT ACTIVE. This returns a clear failure until merchant credentials are
 * supplied. When they are, the remaining work is to compute the HMAC-SHA256
 * "Secure Hash" over the sorted request fields using JAZZCASH_INTEGRITY_SALT
 * and post the form to the JazzCash endpoint. The transaction is only ever
 * marked PAID from the verified server-side callback, never from the browser.
 */
export async function initJazzCashPayment(_input: {
  orderNumber: string;
  amount: number;
  customerEmail: string;
  customerPhone: string;
}): Promise<GatewayInitResult> {
  if (!isJazzCashConfigured()) {
    return {
      ok: false,
      reason:
        "JazzCash is not configured. Add JAZZCASH_MERCHANT_ID, JAZZCASH_PASSWORD and JAZZCASH_INTEGRITY_SALT to the environment once your merchant account is approved.",
    };
  }
  return {
    ok: false,
    reason:
      "JazzCash credentials are present but the integration has not been completed against a sandbox account yet.",
  };
}

/**
 * Starts an Easypaisa payment.
 *
 * ⚠️ NOT ACTIVE. Same shape as JazzCash: sign the request with
 * EASYPAISA_HASH_KEY, post to the Easypaisa endpoint, and confirm the payment
 * only from the verified server-side callback.
 */
export async function initEasypaisaPayment(_input: {
  orderNumber: string;
  amount: number;
  customerEmail: string;
  customerPhone: string;
}): Promise<GatewayInitResult> {
  if (!isEasypaisaConfigured()) {
    return {
      ok: false,
      reason:
        "Easypaisa is not configured. Add EASYPAISA_STORE_ID and EASYPAISA_HASH_KEY to the environment once your merchant account is approved.",
    };
  }
  return {
    ok: false,
    reason:
      "Easypaisa credentials are present but the integration has not been completed against a sandbox account yet.",
  };
}
