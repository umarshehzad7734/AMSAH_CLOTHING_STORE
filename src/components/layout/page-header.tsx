import Link from "next/link";
import { ChevronRight } from "lucide-react";
import { cn } from "@/lib/utils";

export type Crumb = { label: string; href?: string };

/** Consistent page introduction with breadcrumbs, used across the storefront. */
export function PageHeader({
  eyebrow,
  title,
  description,
  breadcrumbs = [],
  className,
  children,
}: {
  eyebrow?: string;
  title: string;
  description?: string;
  breadcrumbs?: Crumb[];
  className?: string;
  children?: React.ReactNode;
}) {
  return (
    <div className={cn("border-b border-taupe bg-white", className)}>
      <div className="container-amsah py-8 sm:py-11">
        {breadcrumbs.length > 0 && <Breadcrumbs items={breadcrumbs} />}
        {eyebrow && <p className="eyebrow mt-4">{eyebrow}</p>}
        <h1 className="mt-2 text-[30px] sm:text-[40px]">{title}</h1>
        {description && (
          <p className="mt-3 max-w-2xl text-[14px] leading-relaxed text-charcoal">{description}</p>
        )}
        {children}
      </div>
    </div>
  );
}

export function Breadcrumbs({ items }: { items: Crumb[] }) {
  return (
    <nav aria-label="Breadcrumb">
      <ol className="flex flex-wrap items-center gap-1.5 text-[12px] text-charcoal">
        <li>
          <Link
            href="/"
            className="inline-flex min-h-6 items-center px-0.5 transition-colors hover:text-espresso"
          >
            Home
          </Link>
        </li>
        {items.map((item, index) => (
          <li key={`${item.label}-${index}`} className="flex items-center gap-1.5">
            <ChevronRight aria-hidden className="h-3 w-3 text-charcoal-light" />
            {item.href ? (
              <Link
                href={item.href}
                className="inline-flex min-h-6 items-center px-0.5 transition-colors hover:text-espresso"
              >
                {item.label}
              </Link>
            ) : (
              <span aria-current="page" className="text-espresso">
                {item.label}
              </span>
            )}
          </li>
        ))}
      </ol>
    </nav>
  );
}
