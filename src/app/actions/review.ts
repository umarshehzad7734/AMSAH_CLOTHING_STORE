"use server";

import { revalidatePath } from "next/cache";
import { prisma } from "@/lib/prisma";
import { getCurrentUser, requireAdmin } from "@/lib/auth";
import { getReviewEligibility } from "@/server/reviews";
import { fieldErrors, reviewSchema } from "@/lib/validation";
import { echoValues, type FormState } from "@/lib/form-state";
import { consumeRateLimit, describeWait } from "@/lib/rate-limit";

/**
 * Saves a customer's review.
 *
 * Eligibility is re-checked here, not just in the UI: only a signed-in
 * customer with a delivered order containing the product can review it.
 */
export async function submitReviewAction(_prev: FormState, formData: FormData): Promise<FormState> {
  const user = await getCurrentUser();
  const values = echoValues(formData);

  if (!user) {
    return { ok: false, message: "Please sign in to leave a review.", values };
  }

  const parsed = reviewSchema.safeParse({
    productId: formData.get("productId"),
    rating: Number(formData.get("rating") ?? 0),
    title: formData.get("title") ?? "",
    body: formData.get("body"),
  });

  if (!parsed.success) {
    return { ok: false, errors: fieldErrors(parsed.error), values };
  }

  const { productId, rating, title, body } = parsed.data;

  const product = await prisma.product.findFirst({
    where: { id: productId, status: "ACTIVE" },
    select: { id: true, slug: true },
  });
  if (!product) return { ok: false, message: "This product is no longer available.", values };

  const check = await consumeRateLimit(`review:user:${user.id}`, 15, 60 * 60);
  if (!check.allowed) {
    return {
      ok: false,
      message: `Please wait ${describeWait(check.retryAfter)} before posting another review.`,
      values,
    };
  }

  const eligibility = await getReviewEligibility(productId, user.id);
  if (!eligibility.canReview) {
    return {
      ok: false,
      message:
        eligibility.reason === "not-purchased"
          ? "Only customers who have received this product can review it."
          : "You cannot review this product.",
      values,
    };
  }

  await prisma.review.upsert({
    where: { productId_userId: { productId, userId: user.id } },
    update: { rating, title: title || null, body },
    create: { productId, userId: user.id, rating, title: title || null, body },
  });

  revalidatePath(`/products/${product.slug}`);
  revalidatePath("/account/reviews");

  return {
    ok: true,
    message: eligibility.existingReview
      ? "Your review has been updated. Thank you."
      : "Thank you for your review.",
  };
}

export async function deleteOwnReviewAction(productId: string) {
  const user = await getCurrentUser();
  if (!user) return { ok: false, message: "Please sign in again." };

  const deleted = await prisma.review.deleteMany({ where: { productId, userId: user.id } });
  if (deleted.count === 0) return { ok: false, message: "That review could not be found." };

  const product = await prisma.product.findUnique({
    where: { id: productId },
    select: { slug: true },
  });
  if (product) revalidatePath(`/products/${product.slug}`);
  revalidatePath("/account/reviews");

  return { ok: true, message: "Your review has been removed." };
}

// --- Admin moderation --------------------------------------------------------

export async function setReviewApprovalAction(reviewId: string, isApproved: boolean) {
  await requireAdmin();

  const review = await prisma.review.update({
    where: { id: reviewId },
    data: { isApproved },
    select: { product: { select: { slug: true } } },
  });

  revalidatePath(`/products/${review.product.slug}`);
  revalidatePath("/admin/reviews");
  return { ok: true, message: isApproved ? "Review published." : "Review hidden." };
}

export async function deleteReviewAction(reviewId: string) {
  await requireAdmin();

  const review = await prisma.review.delete({
    where: { id: reviewId },
    select: { product: { select: { slug: true } } },
  });

  revalidatePath(`/products/${review.product.slug}`);
  revalidatePath("/admin/reviews");
  return { ok: true, message: "Review deleted." };
}
