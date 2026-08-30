"use client";

import * as React from "react";
import { MessageCircle, Phone, X } from "lucide-react";
import { WhatsAppIcon } from "@/components/ui/social-icons";
import { cn } from "@/lib/utils";

/**
 * Floating WhatsApp / call buttons. Both links are computed on the server and
 * passed in; when a number is still a placeholder its link is null and the
 * button is not rendered at all.
 */
export function FloatingContact({
  whatsappHref,
  telHref,
}: {
  whatsappHref: string | null;
  telHref: string | null;
}) {
  const [expanded, setExpanded] = React.useState(false);

  if (!whatsappHref && !telHref) return null;

  const single = !whatsappHref || !telHref;

  return (
    <div className="fixed bottom-5 right-4 z-40 flex flex-col items-end gap-2.5 sm:bottom-6 sm:right-6">
      {(expanded || single) && (
        <>
          {telHref && (
            <a
              href={telHref}
              className="animate-fade-up flex items-center gap-2.5 rounded-full border border-taupe bg-white px-4 py-2.5 text-[13px] font-medium text-espresso shadow-[var(--shadow-raised)] transition-transform hover:scale-[1.03]"
            >
              <Phone aria-hidden className="h-4 w-4" />
              Call us
            </a>
          )}
          {whatsappHref && (
            <a
              href={whatsappHref}
              target="_blank"
              rel="noreferrer noopener"
              className="animate-fade-up flex items-center gap-2.5 rounded-full bg-[#25D366] px-4 py-2.5 text-[13px] font-medium text-white shadow-[var(--shadow-raised)] transition-transform hover:scale-[1.03]"
            >
              <WhatsAppIcon className="h-4 w-4" />
              WhatsApp
            </a>
          )}
        </>
      )}

      {!single && (
        <button
          type="button"
          onClick={() => setExpanded((open) => !open)}
          aria-expanded={expanded}
          aria-label={expanded ? "Close contact options" : "Contact us"}
          className={cn(
            "flex h-12 w-12 items-center justify-center rounded-full bg-espresso text-ivory shadow-[var(--shadow-raised)]",
            "transition-transform duration-300 hover:scale-105",
          )}
        >
          {expanded ? (
            <X aria-hidden className="h-5 w-5" />
          ) : (
            <MessageCircle aria-hidden className="h-5 w-5" />
          )}
        </button>
      )}
    </div>
  );
}
