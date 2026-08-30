"use client";

import * as React from "react";
import { createPortal } from "react-dom";
import { Check, Info, TriangleAlert, X, CircleAlert } from "lucide-react";
import { cn } from "@/lib/utils";

type ToastTone = "success" | "error" | "info" | "warning";
type Toast = { id: number; title: string; description?: string; tone: ToastTone };

type ToastContextValue = {
  toast: (input: { title: string; description?: string; tone?: ToastTone }) => void;
};

const ToastContext = React.createContext<ToastContextValue | null>(null);

/** Access the toast queue. Safe to call from any client component. */
export function useToast() {
  const ctx = React.useContext(ToastContext);
  if (!ctx) throw new Error("useToast must be used inside <ToastProvider>");
  return ctx;
}

const icons: Record<ToastTone, React.ElementType> = {
  success: Check,
  error: CircleAlert,
  info: Info,
  warning: TriangleAlert,
};

const toneStyles: Record<ToastTone, string> = {
  success: "border-l-success",
  error: "border-l-danger",
  info: "border-l-info",
  warning: "border-l-warning",
};

const iconColors: Record<ToastTone, string> = {
  success: "text-success",
  error: "text-danger",
  info: "text-info",
  warning: "text-warning",
};

export function ToastProvider({ children }: { children: React.ReactNode }) {
  const [toasts, setToasts] = React.useState<Toast[]>([]);
  const [mounted, setMounted] = React.useState(false);
  const nextId = React.useRef(1);

  React.useEffect(() => setMounted(true), []);

  const dismiss = React.useCallback((id: number) => {
    setToasts((current) => current.filter((t) => t.id !== id));
  }, []);

  const toast = React.useCallback<ToastContextValue["toast"]>(
    ({ title, description, tone = "success" }) => {
      const id = nextId.current++;
      setToasts((current) => [...current.slice(-2), { id, title, description, tone }]);
      setTimeout(() => dismiss(id), 4500);
    },
    [dismiss],
  );

  const value = React.useMemo(() => ({ toast }), [toast]);

  return (
    <ToastContext.Provider value={value}>
      {children}
      {mounted &&
        createPortal(
          <div
            aria-live="polite"
            aria-atomic="false"
            className="pointer-events-none fixed inset-x-0 bottom-0 z-[80] flex flex-col items-center gap-2 p-4 sm:inset-x-auto sm:right-0 sm:top-0 sm:items-end sm:p-6"
          >
            {toasts.map((t) => {
              const Icon = icons[t.tone];
              return (
                <div
                  key={t.id}
                  role="status"
                  className={cn(
                    "animate-fade-up pointer-events-auto flex w-full max-w-sm items-start gap-3 rounded-[2px]",
                    "border border-l-2 border-taupe bg-white px-4 py-3 shadow-[var(--shadow-raised)]",
                    toneStyles[t.tone],
                  )}
                >
                  <Icon aria-hidden className={cn("mt-0.5 h-4 w-4 shrink-0", iconColors[t.tone])} />
                  <div className="min-w-0 flex-1">
                    <p className="text-[13px] font-medium text-espresso">{t.title}</p>
                    {t.description && (
                      <p className="mt-0.5 text-[12px] text-charcoal">{t.description}</p>
                    )}
                  </div>
                  <button
                    type="button"
                    onClick={() => dismiss(t.id)}
                    aria-label="Dismiss notification"
                    className="-mr-1 -mt-1 rounded-[2px] p-1 text-charcoal-light transition-colors hover:text-espresso"
                  >
                    <X aria-hidden className="h-3.5 w-3.5" />
                  </button>
                </div>
              );
            })}
          </div>,
          document.body,
        )}
    </ToastContext.Provider>
  );
}
