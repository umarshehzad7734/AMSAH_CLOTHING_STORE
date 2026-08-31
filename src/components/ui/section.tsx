import * as React from "react";
import Link from "next/link";
import { ArrowRight } from "lucide-react";
import { cn } from "@/lib/utils";

/** Standard editorial heading used across every homepage / listing section. */
export function SectionHeading({
  eyebrow,
  title,
  description,
  href,
  linkLabel = "View all",
  align = "center",
  className,
}: {
  eyebrow?: string;
  title: string;
  description?: string;
  href?: string;
  linkLabel?: string;
  align?: "center" | "left";
  className?: string;
}) {
  return (
    <div
      className={cn(
        "mb-10 flex flex-col gap-3",
        align === "center" ? "items-center text-center" : "items-start",
        href && align === "left" && "sm:flex-row sm:items-end sm:justify-between",
        className,
      )}
    >
      <div className={cn(align === "center" && "flex flex-col items-center")}>
        {eyebrow && <p className="eyebrow mb-2.5">{eyebrow}</p>}
        <h2 className="text-[26px] sm:text-[32px]">{title}</h2>
        {description && (
          <p className={cn("mt-3 max-w-xl text-[14px] text-charcoal", align === "center" && "mx-auto")}>
            {description}
          </p>
        )}
      </div>
      {href && (
        <Link
          href={href}
          className="link-underline inline-flex min-h-6 items-center gap-1.5 text-[12px] font-medium uppercase tracking-[0.12em] text-espresso"
        >
          {linkLabel}
          <ArrowRight aria-hidden className="h-3.5 w-3.5" />
        </Link>
      )}
    </div>
  );
}

export function Section({
  className,
  tone = "ivory",
  children,
  ...props
}: { tone?: "ivory" | "white" | "ivory-deep" | "espresso" } & React.HTMLAttributes<HTMLElement>) {
  const tones = {
    ivory: "bg-ivory",
    white: "bg-white",
    "ivory-deep": "bg-ivory-deep",
    espresso: "bg-espresso text-ivory",
  } as const;
  return (
    <section className={cn("py-14 sm:py-20", tones[tone], className)} {...props}>
      <div className="container-amsah">{children}</div>
    </section>
  );
}
