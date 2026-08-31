"use client";

import * as React from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { Eye, EyeOff, MessageSquare, Trash2 } from "lucide-react";
import { deleteReviewAction, setReviewApprovalAction } from "@/app/actions/review";
import { StarRating } from "@/components/product/product-reviews";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Modal } from "@/components/ui/modal";
import { EmptyState } from "@/components/ui/empty-state";
import { useToast } from "@/components/ui/toast";
import { formatDateTime } from "@/lib/client-utils";
import { cn } from "@/lib/utils";

export type AdminReviewRow = {
  id: string;
  rating: number;
  title: string | null;
  body: string;
  isApproved: boolean;
  createdAt: Date;
  user: { id: string; name: string; email: string };
  product: { id: string; name: string; slug: string };
};

export function ReviewModeration({ reviews }: { reviews: AdminReviewRow[] }) {
  const [confirmDelete, setConfirmDelete] = React.useState<AdminReviewRow | null>(null);
  const [pending, startTransition] = React.useTransition();
  const router = useRouter();
  const { toast } = useToast();

  const toggle = (review: AdminReviewRow) => {
    startTransition(async () => {
      const result = await setReviewApprovalAction(review.id, !review.isApproved);
      toast({ title: result.message, tone: "success" });
      router.refresh();
    });
  };

  const remove = (review: AdminReviewRow) => {
    startTransition(async () => {
      const result = await deleteReviewAction(review.id);
      toast({ title: result.message, tone: "success" });
      setConfirmDelete(null);
      router.refresh();
    });
  };

  if (reviews.length === 0) {
    return (
      <EmptyState
        icon={MessageSquare}
        title="No reviews yet"
        description="Reviews left by customers who have received an order appear here."
      />
    );
  }

  return (
    <>
      <ul className="space-y-3">
        {reviews.map((review) => (
          <li
            key={review.id}
            className={cn(
              "border bg-white p-4",
              review.isApproved ? "border-taupe" : "border-warning/50",
            )}
          >
            <div className="flex flex-wrap items-start justify-between gap-3">
              <div className="min-w-0">
                <div className="flex flex-wrap items-center gap-2.5">
                  <StarRating rating={review.rating} />
                  <Link
                    href={`/products/${review.product.slug}`}
                    className="text-[14px] font-medium text-espresso underline-offset-2 hover:underline"
                  >
                    {review.product.name}
                  </Link>
                  <Badge tone={review.isApproved ? "success" : "warning"}>
                    {review.isApproved ? "Published" : "Hidden"}
                  </Badge>
                </div>
                <p className="mt-1 text-[13px] text-charcoal">
                  <Link
                    href={`/admin/customers/${review.user.id}`}
                    className="underline underline-offset-2"
                  >
                    {review.user.name}
                  </Link>{" "}
                  · {review.user.email}
                </p>
                <p className="mt-0.5 text-[12px] text-charcoal-light">
                  {formatDateTime(review.createdAt)}
                </p>
              </div>

              <div className="flex shrink-0 gap-1.5">
                <Button variant="ghost" size="sm" disabled={pending} onClick={() => toggle(review)}>
                  {review.isApproved ? (
                    <>
                      <EyeOff aria-hidden className="h-3.5 w-3.5" />
                      Hide
                    </>
                  ) : (
                    <>
                      <Eye aria-hidden className="h-3.5 w-3.5" />
                      Publish
                    </>
                  )}
                </Button>
                <Button
                  variant="ghost"
                  size="sm"
                  disabled={pending}
                  onClick={() => setConfirmDelete(review)}
                  className="text-danger hover:bg-danger-soft"
                >
                  <Trash2 aria-hidden className="h-3.5 w-3.5" />
                  Delete
                </Button>
              </div>
            </div>

            {review.title && (
              <p className="mt-3 text-[13.5px] font-medium text-espresso">{review.title}</p>
            )}
            <p className="mt-1 whitespace-pre-line border-t border-taupe pt-3 text-[13.5px] leading-relaxed text-charcoal">
              {review.body}
            </p>
          </li>
        ))}
      </ul>

      <Modal
        open={!!confirmDelete}
        onClose={() => setConfirmDelete(null)}
        title="Delete review"
        side="center"
        className="max-w-sm"
      >
        <div className="p-5">
          <p className="text-[14px] text-charcoal">
            Delete this review permanently? To take it off the site without deleting it, use
            &ldquo;Hide&rdquo; instead.
          </p>
          <div className="mt-5 flex gap-2.5">
            <Button
              variant="danger"
              loading={pending}
              onClick={() => confirmDelete && remove(confirmDelete)}
            >
              Delete
            </Button>
            <Button variant="outline" onClick={() => setConfirmDelete(null)}>
              Cancel
            </Button>
          </div>
        </div>
      </Modal>
    </>
  );
}
