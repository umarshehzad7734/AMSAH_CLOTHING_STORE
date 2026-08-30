/**
 * AMSAH CLOTHING STORE — central site configuration.
 *
 * Every piece of business information lives here, driven by environment
 * variables so nothing has to be hunted down across the codebase.
 *
 * IMPORTANT: all contact details, social links and bank details currently hold
 * PLACEHOLDER values. Replace them in `.env` once real details are available —
 * no code changes required. Placeholders are detected at runtime and the UI
 * hides or disables the relevant element rather than showing a fake number.
 */

const env = (key: string, fallback = ""): string =>
  (process.env[key] ?? "").trim() || fallback;

/** A value is a placeholder when it is blank or still contains our marker text. */
export function isPlaceholder(value: string | undefined | null): boolean {
  if (!value) return true;
  const v = value.trim().toLowerCase();
  if (!v) return true;
  return (
    v.includes("to be provided") ||
    v.includes("example") ||
    v.includes("change-me") ||
    /^\+?9?2?0{6,}$/.test(v.replace(/[\s()-]/g, ""))
  );
}

export const siteConfig = {
  name: "AMSAH",
  fullName: "AMSAH Clothing Store",
  tagline: "Modern eastern wear for women, girls, boys and kids.",
  description:
    "AMSAH Clothing Store — thoughtfully designed clothing for women, girls, boys and kids. Premium fabrics, considered detailing and honest pricing.",
  url: env("NEXT_PUBLIC_SITE_URL", "http://localhost:3000"),
  locale: "en_PK",

  contact: {
    /** Digits only, international format, no leading "+" (wa.me requirement). */
    whatsapp: env("NEXT_PUBLIC_WHATSAPP_NUMBER"),
    phone: env("NEXT_PUBLIC_BUSINESS_PHONE"),
    email: env("NEXT_PUBLIC_BUSINESS_EMAIL"),
    address: env("NEXT_PUBLIC_BUSINESS_ADDRESS"),
    hours: "Monday to Saturday, 10:00 AM – 7:00 PM (PKT)",
  },

  social: {
    instagram: env("NEXT_PUBLIC_INSTAGRAM_URL"),
    facebook: env("NEXT_PUBLIC_FACEBOOK_URL"),
    tiktok: env("NEXT_PUBLIC_TIKTOK_URL"),
  },

  bank: {
    name: env("NEXT_PUBLIC_BANK_NAME"),
    accountTitle: env("NEXT_PUBLIC_BANK_ACCOUNT_TITLE"),
    accountNumber: env("NEXT_PUBLIC_BANK_ACCOUNT_NUMBER"),
    iban: env("NEXT_PUBLIC_BANK_IBAN"),
  },
} as const;

/** Currency + shipping rules. Single source of truth for all money maths. */
export const commerceConfig = {
  currency: env("NEXT_PUBLIC_CURRENCY", "PKR"),
  currencySymbol: "Rs.",
  /** Flat shipping fee applied to every order below the free threshold. */
  shippingFlatRate: Number(env("NEXT_PUBLIC_SHIPPING_FLAT_RATE", "250")),
  /** Order subtotal (after discount) at or above which shipping is free. */
  freeShippingThreshold: Number(env("NEXT_PUBLIC_FREE_SHIPPING_THRESHOLD", "5000")),
  /** Maximum units of a single variant allowed in one order. */
  maxQuantityPerItem: 10,
  estimatedDeliveryDays: { min: 3, max: 5 },
} as const;

export type SiteConfig = typeof siteConfig;
