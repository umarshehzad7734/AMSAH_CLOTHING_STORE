"use client";

import * as React from "react";
import { useActionState } from "react";
import { useRouter } from "next/navigation";
import { Trash2 } from "lucide-react";
import { submitReviewAction, deleteOwnReviewAction } from "@/app/actions/review";
import { emptyFormState } from "@/lib/form-state";
import { Button, ButtonLink } from "@/components/ui/button";
import { Field, Input, Textarea } from "@/components/ui/input";
import { Alert } from "@/components/ui/alert";
import { StarRatingInput } from "@/components/product/star-rating-input";
import { useToast } from "@/components/ui/toast";

export type ExistingReview = {
  id: string;
  rating: number;
  title: string | null;
  body: string;
  isApproved: boolean;
};

export function ReviewForm({
  productId,
  productSlug,
  canReview,
  reason,
  existingReview,
}: {
  productId: string;
  productSlug: string;
  canReview: boolean;
  reason: "sign-in" | "not-purchased" | "eligible" | "already-reviewed";
  existingReview: ExistingReview | null;
}) {
  const [state, action, pending] = useActionState(submitReviewAction, emptyFormState);
  const [rating, setRating] = React.useState(existingReview?.rating ?? 0);
  const [open, setOpen] = React.useState(false);
  const [deleting, startDelete] = React.useTransition();
  const router = useRouter();
  const { toast } = useToast();

  if (reason === "sign-in") {
    return (
      <div className="border border-taupe bg-ivory p-4">
        <p className="text-[13.5px] text-charcoal">
          Bought this piece? Sign in to share what you thought of it.
        </p>
        <ButtonLink
          href={`/login?redirectTo=${encodeURIComponent(`/products/${productSlug}`)}`}
          variant="outline"
          size="sm"
          className="mt-3"
        >
          Sign in to review
        </ButtonLink>
      </div>
    );
  }

  if (!canReview) {
    return (
      <p className="border border-taupe bg-ivory p-4 text-[13.5px] text-charcoal">
        Only customers who have received this product can review it. Reviews open once your order is
        marked as delivered.
      </p>
    );
  }

  const remove = () => {
    startDelete(async () => {
      const result = await deleteOwnReviewAction(productId);
      toast({ title: result.message ?? "", tone: result.ok ? "success" : "error" });
      if (result.ok) {
        setRating(0);
        setOpen(false);
        router.refresh();
      }
    });
  };

  if (state.ok) {
    return (
      <Alert tone="success" title="Review saved">
        {state.message}
      </Alert>
    );
  }

  if (existingReview && !open) {
    return (
      <div className="border border-taupe bg-ivory p-4">
        <p className="text-[13.5px] text-charcoal">
          You reviewed this product with {existingReview.rating} star
          {existingReview.rating === 1 ? "" : "s"}.
          {!existingReview.isApproved && " It is waiting to be published."}
        </p>
        <div className="mt-3 flex flex-wrap gap-2">
          <Button variant="outline" size="sm" onClick={() => setOpen(true)}>
            Edit your review
          </Button>
          <Button
            variant="ghost"
            size="sm"
            loading={deleting}
            onClick={remove}
            className="text-danger hover:bg-danger-soft"
          >
            <Trash2 aria-hidden className="h-3.5 w-3.5" />
            Remove
          </Button>
        </div>
      </div>
    );
  }

  return (
    <form action={action} className="space-y-4 border border-taupe bg-ivory p-4">
      <input type="hidden" name="productId" value={productId} />

      <h4 className="text-[13px] font-medium uppercase tracking-[0.1em] text-espresso">
        {existingReview ? "Edit your review" : "Write a review"}
      </h4>

      {state.message && !state.ok && <Alert tone="danger">{state.message}</Alert>}

      <div>
        <p className="mb-2 text-[12px] font-medium uppercase tracking-[0.08em] text-charcoal">
          Rating <span className="text-rose">*</span>
        </p>
        <StarRatingInput
          name="rating"
          value={rating}
          onChange={setRating}
          invalid={!!state.errors?.rating}
        />
        {state.errors?.rating && (
          <p role="alert" className="mt-1.5 text-[12px] text-danger">
            {state.errors.rating}
          </p>
        )}
      </div>

      <Field id="review-title" label="Title" error={state.errors?.title}>
        <Input
          id="review-title"
          name="title"
          defaultValue={state.values?.title ?? existingReview?.title ?? ""}
          placeholder="Sums it up in a few words"
          maxLength={120}
        />
      </Field>

      <Field
        id="review-body"
        label="Your review"
        hint="How does it fit? How is the fabric? Would you buy it again?"
        required
        error={state.errors?.body}
      >
        <Textarea
          id="review-body"
          name="body"
          defaultValue={state.values?.body ?? existingReview?.body ?? ""}
          className="min-h-28"
          maxLength={2000}
          required
          invalid={!!state.errors?.body}
        />
      </Field>

      <div className="flex flex-wrap gap-2">
        <Button type="submit" size="sm" loading={pending}>
          {existingReview ? "Update review" : "Submit review"}
        </Button>
        {existingReview && (
          <Button type="button" variant="outline" size="sm" onClick={() => setOpen(false)}>
            Cancel
          </Button>
        )}
      </div>
    </form>
  );
}
