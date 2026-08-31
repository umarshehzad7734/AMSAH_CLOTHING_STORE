import type { Metadata } from "next";
import Link from "next/link";
import { requireAdmin } from "@/lib/auth";
import { listAllReviews } from "@/server/reviews";
import { AdminPageHeader } from "@/components/admin/admin-ui";
import { ReviewModeration } from "@/components/admin/review-moderation";
import { cn } from "@/lib/utils";

export const metadata: Metadata = { title: "Reviews" };
export const dynamic = "force-dynamic";

const FILTERS = [
  { value: "all", label: "All reviews" },
  { value: "pending", label: "Hidden only" },
] as const;

export default async function AdminReviewsPage({
  searchParams,
}: {
  searchParams: Promise<{ filter?: string }>;
}) {
  await requireAdmin();
  const { filter } = await searchParams;
  const active = filter === "pending" ? "pending" : "all";
  const reviews = await listAllReviews(active);

  return (
    <>
      <AdminPageHeader
        title="Reviews"
        description="Reviews are published as soon as they are written. Hide anything you do not want on the site."
      />

      <nav aria-label="Review filter" className="mb-5 flex flex-wrap gap-2">
        {FILTERS.map((option) => (
          <Link
            key={option.value}
            href={option.value === "all" ? "/admin/reviews" : `/admin/reviews?filter=${option.value}`}
            aria-current={active === option.value ? "page" : undefined}
            className={cn(
              "border px-3.5 py-2 text-[12px] uppercase tracking-[0.1em] transition-colors",
              active === option.value
                ? "border-espresso bg-espresso text-ivory"
                : "border-taupe bg-white text-charcoal hover:border-espresso hover:text-espresso",
            )}
          >
            {option.label}
          </Link>
        ))}
      </nav>

      <ReviewModeration reviews={reviews} />
    </>
  );
}
