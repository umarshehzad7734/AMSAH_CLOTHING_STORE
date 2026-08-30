import { WhatsAppIcon } from "@/components/ui/social-icons";
import { productEnquiryMessage, whatsappLink } from "@/lib/contact-links";

/**
 * "Ask on WhatsApp" for a specific product. Renders nothing until a real
 * WhatsApp number is configured, so no invented number is ever shown.
 */
export function WhatsAppEnquiry({ productName }: { productName: string }) {
  const href = whatsappLink(productEnquiryMessage(productName));
  if (!href) return null;

  return (
    <a
      href={href}
      target="_blank"
      rel="noreferrer noopener"
      className="flex w-full items-center justify-center gap-2.5 border border-taupe bg-white py-3 text-[12px] font-medium uppercase tracking-[0.1em] text-espresso transition-colors hover:border-espresso"
    >
      <WhatsAppIcon className="h-4 w-4 text-[#25D366]" />
      Ask about this product on WhatsApp
    </a>
  );
}
