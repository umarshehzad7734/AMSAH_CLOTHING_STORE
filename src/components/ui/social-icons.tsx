import type { SVGProps } from "react";

/**
 * Brand marks are not part of the icon library, so they live here as small
 * inline SVGs. All are decorative — the accessible name comes from the link.
 */

export function InstagramIcon(props: SVGProps<SVGSVGElement>) {
  return (
    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.6"
      strokeLinecap="round" strokeLinejoin="round" aria-hidden focusable="false" {...props}>
      <rect x="3" y="3" width="18" height="18" rx="5" />
      <circle cx="12" cy="12" r="4" />
      <circle cx="17.2" cy="6.8" r="1.1" fill="currentColor" stroke="none" />
    </svg>
  );
}

export function FacebookIcon(props: SVGProps<SVGSVGElement>) {
  return (
    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.6"
      strokeLinecap="round" strokeLinejoin="round" aria-hidden focusable="false" {...props}>
      <path d="M15 3h-2.5A4 4 0 0 0 8.5 7v3H6v4h2.5v7h4v-7H15l.5-4h-3V7.4c0-.7.3-1 1-1H15V3Z" />
    </svg>
  );
}

export function TikTokIcon(props: SVGProps<SVGSVGElement>) {
  return (
    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.6"
      strokeLinecap="round" strokeLinejoin="round" aria-hidden focusable="false" {...props}>
      <path d="M14 3v11.2a3.4 3.4 0 1 1-2.6-3.3" />
      <path d="M14 3c.4 2.4 2 4 4.4 4.2" />
    </svg>
  );
}

export function WhatsAppIcon(props: SVGProps<SVGSVGElement>) {
  return (
    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.6"
      strokeLinecap="round" strokeLinejoin="round" aria-hidden focusable="false" {...props}>
      <path d="M3.5 20.5l1.3-4.3A8.2 8.2 0 1 1 8 19.4l-4.5 1.1Z" />
      <path d="M9 9.2c0 3 2.4 5.2 5 5.6.6.1 1.1-.4 1.1-1v-.9l-2-.7-.8.9a5.4 5.4 0 0 1-2.2-2.3l.9-.8-.7-2h-.9c-.6 0-1.1.5-1 1.1Z" />
    </svg>
  );
}
