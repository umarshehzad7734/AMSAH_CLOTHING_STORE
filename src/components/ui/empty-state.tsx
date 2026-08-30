import * as React from "react";
import { cn } from "@/lib/utils";

export function EmptyState({
  icon: Icon,
  title,
  description,
  action,
  className,
}: {
  icon?: React.ElementType;
  title: string;
  description?: string;
  action?: React.ReactNode;
  className?: string;
}) {
  return (
    <div className={cn("flex flex-col items-center justify-center px-6 py-20 text-center", className)}>
      {Icon && (
        <span className="mb-5 flex h-14 w-14 items-center justify-center rounded-full bg-taupe/40">
          <Icon aria-hidden className="h-6 w-6 text-charcoal" />
        </span>
      )}
      <h2 className="text-xl">{title}</h2>
      {description && <p className="mt-2 max-w-md text-[14px] text-charcoal">{description}</p>}
      {action && <div className="mt-7">{action}</div>}
    </div>
  );
}
