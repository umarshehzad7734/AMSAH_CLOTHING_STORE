import { isPlaceholder, siteConfig } from "@/config/site";

/**
 * Builds a wa.me link with a pre-filled message. Returns null when no real
 * WhatsApp number has been configured, so the UI can hide the button rather
 * than link somewhere invented.
 */
export function whatsappLink(message?: string): string | null {
  const number = siteConfig.contact.whatsapp.replace(/[^\d]/g, "");
  if (!number || isPlaceholder(siteConfig.contact.whatsapp)) return null;
  const text = message ? `?text=${encodeURIComponent(message)}` : "";
  return `https://wa.me/${number}${text}`;
}

/** `tel:` link for the business phone, or null when it is still a placeholder. */
export function telLink(): string | null {
  const phone = siteConfig.contact.phone;
  if (isPlaceholder(phone)) return null;
  return `tel:${phone.replace(/[^\d+]/g, "")}`;
}

export function productEnquiryMessage(productName: string): string {
  return `Hello ${siteConfig.fullName}, I am interested in ${productName}.`;
}

export function generalEnquiryMessage(): string {
  return `Hello ${siteConfig.fullName}, I would like to ask about your collection.`;
}
