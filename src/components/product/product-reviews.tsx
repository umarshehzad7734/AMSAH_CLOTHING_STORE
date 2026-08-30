import { Star } from "lucide-react";
import { formatDate } from "@/lib/utils";
import { cn } from "@/lib/utils";

export type ReviewData = {
  id: string;
  rating: number;
  title: string | null;
  body: string;
  createdAt: Date;
  user: { name: string };
};

export function StarRating({ rating, className }: { rating: number; className?: string }) {
  return (
    <span className={cn("inline-flex items-center gap-0.5", className)} aria-label={`${rating} out of 5 stars`}>
      {[1, 2, 3, 4, 5].map((star) => (
        <Star
          key={star}
          aria-hidden
          className={cn("h-3.5 w-3.5", star <= rating ? "fill-gold text-gold" : "text-taupe")}
        />
      ))}
    </span>
  );
}

export function ProductReviews({ reviews }: { reviews: ReviewData[] }) {
  if (reviews.length === 0) {
    return (
      <p className="text-[13.5px] text-charcoal">
        No reviews yet. Customers who have bought this piece can leave the first one.
      </p>
    );
  }

  const average = reviews.reduce((sum, r) => sum + r.rating, 0) / reviews.length;

  return (
    <div className="space-y-6">
      <div className="flex items-center gap-3">
        <StarRating rating={Math.round(average)} />
        <p className="text-[13px] text-charcoal">
          {average.toFixed(1)} out of 5 · {reviews.length} review{reviews.length === 1 ? "" : "s"}
        </p>
      </div>

      <ul className="divide-y divide-taupe">
        {reviews.map((review) => (
          <li key={review.id} className="py-4 first:pt-0">
            <div className="flex flex-wrap items-center gap-x-3 gap-y-1">
              <StarRating rating={review.rating} />
              <p className="text-[13px] font-medium text-espresso">{review.user.name}</p>
              <p className="text-[12px] text-charcoal-light">{formatDate(review.createdAt)}</p>
            </div>
            {review.title && <p className="mt-2 text-[13.5px] font-medium text-espresso">{review.title}</p>}
            <p className="mt-1 text-[13.5px] leading-relaxed text-charcoal">{review.body}</p>
          </li>
        ))}
      </ul>
    </div>
  );
}
