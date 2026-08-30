"use client";

import * as React from "react";
import { createPortal } from "react-dom";
import { X } from "lucide-react";
import { cn } from "@/lib/utils";

type Side = "center" | "right" | "left" | "bottom";

export type ModalProps = {
  open: boolean;
  onClose: () => void;
  title?: string;
  /** Hides the visible title but keeps it available to screen readers. */
  hideTitle?: boolean;
  side?: Side;
  className?: string;
  children: React.ReactNode;
};

const panelBySide: Record<Side, string> = {
  center:
    "left-1/2 top-1/2 w-[calc(100%-2rem)] max-w-lg -translate-x-1/2 -translate-y-1/2 animate-scale-in",
  right: "right-0 top-0 h-full w-full max-w-md animate-slide-in-right",
  left: "left-0 top-0 h-full w-full max-w-md animate-slide-in-left",
  bottom: "bottom-0 left-0 w-full animate-fade-up rounded-t-[2px]",
};

/**
 * Accessible dialog: focus trap, Escape to close, scroll lock, click-outside.
 * Used for the cart drawer, mobile menu, quick view and confirmations.
 */
export function Modal({
  open,
  onClose,
  title,
  hideTitle,
  side = "center",
  className,
  children,
}: ModalProps) {
  const panelRef = React.useRef<HTMLDivElement>(null);
  const [mounted, setMounted] = React.useState(false);
  const titleId = React.useId();

  React.useEffect(() => setMounted(true), []);

  React.useEffect(() => {
    if (!open) return;
    const previouslyFocused = document.activeElement as HTMLElement | null;
    const { overflow, paddingRight } = document.body.style;
    const scrollbar = window.innerWidth - document.documentElement.clientWidth;
    document.body.style.overflow = "hidden";
    if (scrollbar > 0) document.body.style.paddingRight = `${scrollbar}px`;

    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === "Escape") {
        event.stopPropagation();
        onClose();
        return;
      }
      if (event.key !== "Tab" || !panelRef.current) return;
      const focusable = panelRef.current.querySelectorAll<HTMLElement>(
        'a[href],button:not([disabled]),textarea,input:not([type="hidden"]):not([disabled]),select,[tabindex]:not([tabindex="-1"])',
      );
      if (focusable.length === 0) return;
      const first = focusable[0];
      const last = focusable[focusable.length - 1];
      if (event.shiftKey && document.activeElement === first) {
        event.preventDefault();
        last.focus();
      } else if (!event.shiftKey && document.activeElement === last) {
        event.preventDefault();
        first.focus();
      }
    };

    document.addEventListener("keydown", onKeyDown);
    // Move focus into the dialog on open.
    const timer = window.setTimeout(() => {
      const target = panelRef.current?.querySelector<HTMLElement>(
        'a[href],button:not([disabled]),input:not([disabled]),[tabindex]:not([tabindex="-1"])',
      );
      target?.focus();
    }, 30);

    return () => {
      document.removeEventListener("keydown", onKeyDown);
      window.clearTimeout(timer);
      document.body.style.overflow = overflow;
      document.body.style.paddingRight = paddingRight;
      previouslyFocused?.focus?.();
    };
  }, [open, onClose]);

  if (!mounted || !open) return null;

  return createPortal(
    <div className="fixed inset-0 z-[70]">
      <div
        className="animate-fade-in absolute inset-0 bg-espresso/35 backdrop-blur-[2px]"
        onClick={onClose}
        aria-hidden
      />
      <div
        ref={panelRef}
        role="dialog"
        aria-modal="true"
        aria-labelledby={title ? titleId : undefined}
        className={cn(
          "absolute flex flex-col bg-white shadow-[var(--shadow-raised)]",
          panelBySide[side],
          className,
        )}
      >
        {title && (
          <div
            className={cn(
              "flex shrink-0 items-center justify-between border-b border-taupe px-5 py-4",
              hideTitle && "sr-only",
            )}
          >
            <h2 id={titleId} className="text-[13px] font-medium uppercase tracking-[0.14em] text-espresso">
              {title}
            </h2>
            <button
              type="button"
              onClick={onClose}
              aria-label="Close"
              className="rounded-[2px] p-1 text-charcoal transition-colors hover:text-espresso"
            >
              <X aria-hidden className="h-4.5 w-4.5" />
            </button>
          </div>
        )}
        {hideTitle && (
          <button
            type="button"
            onClick={onClose}
            aria-label="Close"
            className="absolute right-3 top-3 z-10 rounded-[2px] bg-white/90 p-2 text-charcoal transition-colors hover:text-espresso"
          >
            <X aria-hidden className="h-4 w-4" />
          </button>
        )}
        <div className="min-h-0 flex-1 overflow-y-auto">{children}</div>
      </div>
    </div>,
    document.body,
  );
}
