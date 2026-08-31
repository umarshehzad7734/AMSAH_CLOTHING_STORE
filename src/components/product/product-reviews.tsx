import { BadgeCheck, Star } from "lucide-react";
import { ReviewForm, type ExistingReview } from "@/components/product/review-form";
import type { ReviewSummary } from "@/server/reviews";
import { cn, formatDate } from "@/lib/utils";

export type ReviewData = {
  id: string;
  rating: number;
  title: string | null;
  body: string;
  createdAt: Date;
  user: { name: string };
};

export function StarRating({
  rating,
  className,
  size = "sm",
}: {
  rating: number;
  className?: string;
  size?: "sm" | "md";
}) {
  const dimension = size === "md" ? "h-4 w-4" : "h-3.5 w-3.5";
  return (
    <span
      className={cn("inline-flex items-center gap-0.5", className)}
      role="img"
      aria-label={`${rating} out of 5 stars`}
    >
      {[1, 2, 3, 4, 5].map((star) => (
        <Star
          key={star}
          aria-hidden
          className={cn(dimension, star <= Math.round(rating) ? "fill-gold text-gold" : "text-taupe")}
        />
      ))}
    </span>
  );
}

/** Compact rating shown next to the product title. */
export function RatingSummaryLine({ summary }: { summary: ReviewSummary }) {
  if (summary.count === 0) return null;

  return (
    <span className="inline-flex items-center gap-2">
      <StarRating rating={summary.average} />
      <span className="text-[12px] text-charcoal">
        {summary.average.toFixed(1)} · {summary.count} review{summary.count === 1 ? "" : "s"}
      </span>
    </span>
  );
}

export function ProductReviews({
  productId,
  productSlug,
  reviews,
  summary,
  canReview,
  reason,
  existingReview,
}: {
  productId: string;
  productSlug: string;
  reviews: ReviewData[];
  summary: ReviewSummary;
  canReview: boolean;
  reason: "sign-in" | "not-purchased" | "eligible" | "already-reviewed";
  existingReview: ExistingReview | null;
}) {
  return (
    <div className="space-y-6">
      {summary.count > 0 ? (
        <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:gap-8">
          <div className="shrink-0">
            <p className="font-display text-[34px] leading-none text-espresso">
              {summary.average.toFixed(1)}
            </p>
            <StarRating rating={summary.average} size="md" className="mt-1.5" />
            <p className="mt-1 text-[12px] text-charcoal">
              {summary.count} review{summary.count === 1 ? "" : "s"}
            </p>
          </div>

          <ul className="min-w-0 flex-1 space-y-1">
            {([5, 4, 3, 2, 1] as const).map((star) => {
              const count = summary.distribution[star];
              const percent = summary.count ? (count / summary.count) * 100 : 0;
              return (
                <li key={star} className="flex items-center gap-2.5 text-[12px] text-charcoal">
                  <span className="w-8 shrink-0 tabular-nums">{star} ★</span>
                  <span className="h-1.5 min-w-0 flex-1 overflow-hidden rounded-full bg-taupe/50">
                    <span
                      className="block h-full bg-gold"
                      style={{ width: `${percent}%` }}
                      aria-hidden
                    />
                  </span>
                  <span className="w-6 shrink-0 text-right tabular-nums">{count}</span>
                </li>
              );
            })}
          </ul>
        </div>
      ) : (
        <p className="text-[13.5px] text-charcoal">
          No reviews yet. Customers who have received this piece can leave the first one.
        </p>
      )}

      <ReviewForm
        productId={productId}
        productSlug={productSlug}
        canReview={canReview}
        reason={reason}
        existingReview={existingReview}
      />

      {reviews.length > 0 && (
        <ul className="divide-y divide-taupe border-t border-taupe">
          {reviews.map((review) => (
            <li key={review.id} className="py-4">
              <div className="flex flex-wrap items-center gap-x-3 gap-y-1">
                <StarRating rating={review.rating} />
                <p className="text-[13px] font-medium text-espresso">{review.user.name}</p>
                <span className="inline-flex items-center gap-1 text-[11px] text-success">
                  <BadgeCheck aria-hidden className="h-3.5 w-3.5" />
                  Verified purchase
                </span>
                <p className="text-[12px] text-charcoal-light">{formatDate(review.createdAt)}</p>
              </div>
              {review.title && (
                <p className="mt-2 text-[13.5px] font-medium text-espresso">{review.title}</p>
              )}
              <p className="mt-1 whitespace-pre-line text-[13.5px] leading-relaxed text-charcoal">
                {review.body}
              </p>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}
