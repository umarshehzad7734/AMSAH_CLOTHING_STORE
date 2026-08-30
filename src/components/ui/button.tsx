import * as React from "react";
import Link from "next/link";
import { cn } from "@/lib/utils";
import { Loader2 } from "lucide-react";

export type ButtonVariant =
  | "primary"
  | "secondary"
  | "outline"
  | "ghost"
  | "danger"
  | "link";
export type ButtonSize = "sm" | "md" | "lg" | "icon";

const base =
  "inline-flex items-center justify-center gap-2 font-medium tracking-[0.06em] uppercase " +
  "transition-all duration-300 ease-[cubic-bezier(0.22,0.61,0.36,1)] " +
  "disabled:pointer-events-none disabled:opacity-45 select-none rounded-[2px] " +
  "focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-espresso";

const variants: Record<ButtonVariant, string> = {
  primary:
    "bg-espresso text-ivory hover:bg-espresso-soft active:bg-espresso border border-espresso",
  secondary:
    "bg-taupe/50 text-espresso hover:bg-taupe border border-taupe",
  outline:
    "bg-transparent text-espresso border border-espresso hover:bg-espresso hover:text-ivory",
  ghost:
    "bg-transparent text-espresso border border-transparent hover:bg-taupe/40",
  danger:
    "bg-danger text-white hover:opacity-90 border border-danger",
  link:
    "bg-transparent text-espresso underline underline-offset-4 hover:text-charcoal border-0 px-0 normal-case tracking-normal",
};

const sizes: Record<ButtonSize, string> = {
  sm: "h-9 px-4 text-[11px]",
  md: "h-11 px-6 text-[12px]",
  lg: "h-13 px-8 text-[12px]",
  icon: "h-10 w-10 p-0",
};

type CommonProps = {
  variant?: ButtonVariant;
  size?: ButtonSize;
  loading?: boolean;
  fullWidth?: boolean;
};

export type ButtonProps = CommonProps &
  React.ButtonHTMLAttributes<HTMLButtonElement>;

export function Button({
  variant = "primary",
  size = "md",
  loading = false,
  fullWidth = false,
  className,
  children,
  disabled,
  ...props
}: ButtonProps) {
  return (
    <button
      className={cn(base, variants[variant], sizes[size], fullWidth && "w-full", className)}
      disabled={disabled || loading}
      aria-busy={loading || undefined}
      {...props}
    >
      {loading && <Loader2 aria-hidden className="h-4 w-4 animate-spin" />}
      {children}
    </button>
  );
}

export type ButtonLinkProps = CommonProps &
  React.ComponentPropsWithoutRef<typeof Link>;

/** Same visual language as Button, rendered as a Next.js link. */
export function ButtonLink({
  variant = "primary",
  size = "md",
  fullWidth = false,
  className,
  children,
  ...props
}: ButtonLinkProps) {
  return (
    <Link
      className={cn(base, variants[variant], sizes[size], fullWidth && "w-full", className)}
      {...props}
    >
      {children}
    </Link>
  );
}
