"use client";

import { Minus, Plus } from "lucide-react";
import { cn } from "@/lib/utils";

export function QuantityStepper({
  value,
  onChange,
  min = 1,
  max = 10,
  disabled,
  size = "md",
  label = "Quantity",
}: {
  value: number;
  onChange: (next: number) => void;
  min?: number;
  max?: number;
  disabled?: boolean;
  size?: "sm" | "md";
  label?: string;
}) {
  const dim = size === "sm" ? "h-8 w-8" : "h-11 w-11";
  const box = size === "sm" ? "h-8 min-w-8 text-[13px]" : "h-11 min-w-11 text-[14px]";

  return (
    <div
      className={cn("inline-flex items-center border border-taupe", disabled && "opacity-50")}
      role="group"
      aria-label={label}
    >
      <button
        type="button"
        onClick={() => onChange(Math.max(min, value - 1))}
        disabled={disabled || value <= min}
        aria-label="Decrease quantity"
        className={cn(dim, "flex items-center justify-center text-espresso transition-colors hover:bg-taupe/40 disabled:opacity-40 disabled:hover:bg-transparent")}
      >
        <Minus aria-hidden className="h-3.5 w-3.5" />
      </button>
      <span className={cn(box, "flex items-center justify-center px-1 tabular-nums")} aria-live="polite">
        {value}
      </span>
      <button
        type="button"
        onClick={() => onChange(Math.min(max, value + 1))}
        disabled={disabled || value >= max}
        aria-label="Increase quantity"
        className={cn(dim, "flex items-center justify-center text-espresso transition-colors hover:bg-taupe/40 disabled:opacity-40 disabled:hover:bg-transparent")}
      >
        <Plus aria-hidden className="h-3.5 w-3.5" />
      </button>
    </div>
  );
}
