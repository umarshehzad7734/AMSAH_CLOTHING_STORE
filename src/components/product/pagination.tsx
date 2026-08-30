import Link from "next/link";
import { ChevronLeft, ChevronRight } from "lucide-react";
import { cn } from "@/lib/utils";

/** Server-rendered pagination — every page has a real, crawlable URL. */
export function Pagination({
  page,
  totalPages,
  baseQuery,
}: {
  page: number;
  totalPages: number;
  /** The current query string without a `page` key, e.g. "sort=popular". */
  baseQuery: string;
}) {
  if (totalPages <= 1) return null;

  const hrefFor = (target: number) => {
    const params = new URLSearchParams(baseQuery);
    if (target === 1) params.delete("page");
    else params.set("page", String(target));
    const qs = params.toString();
    return qs ? `?${qs}` : "?";
  };

  const pages = pageWindow(page, totalPages);

  return (
    <nav aria-label="Pagination" className="mt-14 flex items-center justify-center gap-1.5">
      <PageLink
        href={hrefFor(page - 1)}
        disabled={page <= 1}
        label="Previous page"
        className="px-2.5"
      >
        <ChevronLeft aria-hidden className="h-4 w-4" />
      </PageLink>

      {pages.map((entry, index) =>
        entry === "…" ? (
          <span key={`gap-${index}`} className="px-2 text-[13px] text-charcoal-light">
            …
          </span>
        ) : (
          <PageLink
            key={entry}
            href={hrefFor(entry)}
            current={entry === page}
            label={`Page ${entry}`}
          >
            {entry}
          </PageLink>
        ),
      )}

      <PageLink
        href={hrefFor(page + 1)}
        disabled={page >= totalPages}
        label="Next page"
        className="px-2.5"
      >
        <ChevronRight aria-hidden className="h-4 w-4" />
      </PageLink>
    </nav>
  );
}

function PageLink({
  href,
  children,
  current,
  disabled,
  label,
  className,
}: {
  href: string;
  children: React.ReactNode;
  current?: boolean;
  disabled?: boolean;
  label: string;
  className?: string;
}) {
  const base = cn(
    "flex h-9 min-w-9 items-center justify-center border px-3 text-[13px] transition-colors",
    className,
  );

  if (disabled) {
    return (
      <span aria-disabled className={cn(base, "border-taupe text-charcoal-light opacity-45")}>
        {children}
      </span>
    );
  }

  return (
    <Link
      href={href}
      aria-label={label}
      aria-current={current ? "page" : undefined}
      className={cn(
        base,
        current
          ? "border-espresso bg-espresso text-ivory"
          : "border-taupe text-charcoal hover:border-espresso hover:text-espresso",
      )}
    >
      {children}
    </Link>
  );
}

/** Compact page list: 1 … 4 5 [6] 7 8 … 20 */
function pageWindow(page: number, totalPages: number): (number | "…")[] {
  if (totalPages <= 7) return Array.from({ length: totalPages }, (_, i) => i + 1);

  const pages: (number | "…")[] = [1];
  const start = Math.max(2, page - 1);
  const end = Math.min(totalPages - 1, page + 1);

  if (start > 2) pages.push("…");
  for (let i = start; i <= end; i++) pages.push(i);
  if (end < totalPages - 1) pages.push("…");
  pages.push(totalPages);

  return pages;
}
