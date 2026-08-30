import * as React from "react";
import { cn } from "@/lib/utils";

export type BadgeTone =
  | "neutral" | "sale" | "new" | "gold" | "success" | "warning" | "danger" | "info";

const tones: Record<BadgeTone, string> = {
  neutral: "bg-taupe/60 text-espresso",
  sale:    "bg-rose text-white",
  new:     "bg-espresso text-ivory",
  gold:    "bg-gold-soft text-[#7a6534]",
  success: "bg-success-soft text-success",
  warning: "bg-warning-soft text-warning",
  danger:  "bg-danger-soft text-danger",
  info:    "bg-info-soft text-info",
};

export function Badge({
  tone = "neutral",
  className,
  children,
  ...props
}: { tone?: BadgeTone } & React.HTMLAttributes<HTMLSpanElement>) {
  return (
    <span
      className={cn(
        "inline-flex items-center rounded-[2px] px-2 py-1 text-[10px] font-medium uppercase tracking-[0.12em]",
        tones[tone],
        className,
      )}
      {...props}
    >
      {children}
    </span>
  );
}
