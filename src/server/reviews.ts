import "server-only";
import { prisma } from "@/lib/prisma";

export type ReviewSummary = {
  count: number;
  average: number;
  /** How many reviews gave each rating, indexed 1–5. */
  distribution: Record<1 | 2 | 3 | 4 | 5, number>;
};

/**
 * Whether the signed-in customer may review this product.
 *
 * Only someone who has actually received the product can review it, which is
 * what makes the "Verified purchase" label meaningful.
 */
export async function getReviewEligibility(productId: string, userId: string | null) {
  if (!userId) {
    return { canReview: false, reason: "sign-in" as const, existingReview: null };
  }

  const [existingReview, deliveredOrder] = await Promise.all([
    prisma.review.findUnique({
      where: { productId_userId: { productId, userId } },
      select: { id: true, rating: true, title: true, body: true, isApproved: true },
    }),
    prisma.orderItem.findFirst({
      where: { productId, order: { userId, status: "DELIVERED" } },
      select: { id: true },
    }),
  ]);

  if (existingReview) {
    return { canReview: true, reason: "already-reviewed" as const, existingReview };
  }
  if (!deliveredOrder) {
    return { canReview: false, reason: "not-purchased" as const, existingReview: null };
  }
  return { canReview: true, reason: "eligible" as const, existingReview: null };
}

/** Approved reviews for a product, newest first, with a rating summary. */
export async function getProductReviews(productId: string) {
  const reviews = await prisma.review.findMany({
    where: { productId, isApproved: true },
    orderBy: { createdAt: "desc" },
    take: 50,
    include: { user: { select: { name: true } } },
  });

  const distribution: ReviewSummary["distribution"] = { 1: 0, 2: 0, 3: 0, 4: 0, 5: 0 };
  for (const review of reviews) {
    const key = Math.min(5, Math.max(1, review.rating)) as 1 | 2 | 3 | 4 | 5;
    distribution[key] += 1;
  }

  const summary: ReviewSummary = {
    count: reviews.length,
    average: reviews.length
      ? reviews.reduce((sum, review) => sum + review.rating, 0) / reviews.length
      : 0,
    distribution,
  };

  return { reviews, summary };
}

/** Every review, for the admin moderation screen. */
export async function listAllReviews(filter: "all" | "pending" = "all") {
  return prisma.review.findMany({
    where: filter === "pending" ? { isApproved: false } : {},
    orderBy: { createdAt: "desc" },
    take: 200,
    include: {
      user: { select: { id: true, name: true, email: true } },
      product: { select: { id: true, name: true, slug: true } },
    },
  });
}

/** Products a customer has received but not yet reviewed. */
export async function getReviewableProducts(userId: string) {
  const items = await prisma.orderItem.findMany({
    where: {
      order: { userId, status: "DELIVERED" },
      productId: { not: null },
      product: { status: "ACTIVE", reviews: { none: { userId } } },
    },
    distinct: ["productId"],
    select: {
      product: {
        select: {
          id: true,
          name: true,
          slug: true,
          images: { select: { url: true }, orderBy: { position: "asc" }, take: 1 },
        },
      },
    },
  });

  return items
    .map((item) => item.product)
    .filter((product): product is NonNullable<typeof product> => !!product);
}
