import * as React from "react";
import { CircleAlert, Info, TriangleAlert, CircleCheck } from "lucide-react";
import { cn } from "@/lib/utils";

type Tone = "info" | "success" | "warning" | "danger";

const styles: Record<Tone, { wrap: string; icon: React.ElementType; color: string }> = {
  info:    { wrap: "border-info/30 bg-info-soft",       icon: Info,        color: "text-info" },
  success: { wrap: "border-success/30 bg-success-soft", icon: CircleCheck, color: "text-success" },
  warning: { wrap: "border-warning/30 bg-warning-soft", icon: TriangleAlert, color: "text-warning" },
  danger:  { wrap: "border-danger/30 bg-danger-soft",   icon: CircleAlert, color: "text-danger" },
};

export function Alert({
  tone = "info",
  title,
  children,
  className,
}: {
  tone?: Tone;
  title?: string;
  children?: React.ReactNode;
  className?: string;
}) {
  const { wrap, icon: Icon, color } = styles[tone];
  return (
    <div
      role={tone === "danger" ? "alert" : "status"}
      className={cn("flex gap-3 rounded-[2px] border px-4 py-3 text-[13px]", wrap, className)}
    >
      <Icon aria-hidden className={cn("mt-0.5 h-4 w-4 shrink-0", color)} />
      <div className="min-w-0">
        {title && <p className="font-medium text-espresso">{title}</p>}
        {children && <div className={cn("text-charcoal", title && "mt-0.5")}>{children}</div>}
      </div>
    </div>
  );
}
