import type { Metadata } from "next";
import Image from "next/image";
import Link from "next/link";
import { MessageSquare, Star } from "lucide-react";
import { requireUser } from "@/lib/auth";
import { getReviewableProducts } from "@/server/reviews";
import { prisma } from "@/lib/prisma";
import { StarRating } from "@/components/product/product-reviews";
import { EmptyState } from "@/components/ui/empty-state";
import { ButtonLink } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Card, CardBody } from "@/components/ui/card";
import { formatDate } from "@/lib/utils";

export const metadata: Metadata = {
  title: "Your Reviews",
  robots: { index: false, follow: false },
};

export default async function AccountReviewsPage() {
  const user = await requireUser();

  const [awaiting, written] = await Promise.all([
    getReviewableProducts(user.id),
    prisma.review.findMany({
      where: { userId: user.id },
      orderBy: { createdAt: "desc" },
      include: {
        product: {
          select: {
            name: true,
            slug: true,
            images: { select: { url: true }, orderBy: { position: "asc" }, take: 1 },
          },
        },
      },
    }),
  ]);

  if (awaiting.length === 0 && written.length === 0) {
    return (
      <EmptyState
        icon={MessageSquare}
        title="Nothing to review yet"
        description="Once an order has been delivered, you can review the pieces in it here."
        action={<ButtonLink href="/shop">Browse the collection</ButtonLink>}
      />
    );
  }

  return (
    <div className="space-y-10">
      {awaiting.length > 0 && (
        <section>
          <h2 className="mb-4 text-[20px]">Waiting for your review</h2>
          <ul className="grid gap-3 sm:grid-cols-2">
            {awaiting.map((product) => (
              <li key={product.id}>
                <Link
                  href={`/products/${product.slug}#reviews`}
                  className="flex items-center gap-3 border border-taupe bg-white p-3 transition-colors hover:border-espresso"
                >
                  <span className="relative h-20 w-15 shrink-0 overflow-hidden bg-ivory-deep">
                    {product.images[0] && (
                      <Image src={product.images[0].url} alt="" fill sizes="60px" className="object-cover" />
                    )}
                  </span>
                  <span className="min-w-0 flex-1">
                    <span className="block truncate text-[14px] text-espresso">{product.name}</span>
                    <span className="mt-1 inline-flex items-center gap-1.5 text-[12px] text-charcoal">
                      <Star aria-hidden className="h-3.5 w-3.5 text-gold" />
                      Write a review
                    </span>
                  </span>
                </Link>
              </li>
            ))}
          </ul>
        </section>
      )}

      {written.length > 0 && (
        <section>
          <h2 className="mb-4 text-[20px]">Your reviews</h2>
          <ul className="space-y-3">
            {written.map((review) => (
              <li key={review.id}>
                <Card>
                  <CardBody>
                    <div className="flex flex-wrap items-center gap-x-3 gap-y-1.5">
                      <StarRating rating={review.rating} />
                      <Link
                        href={`/products/${review.product.slug}#reviews`}
                        className="text-[14px] font-medium text-espresso underline-offset-2 hover:underline"
                      >
                        {review.product.name}
                      </Link>
                      {!review.isApproved && <Badge tone="warning">Hidden</Badge>}
                      <span className="text-[12px] text-charcoal-light">
                        {formatDate(review.createdAt)}
                      </span>
                    </div>
                    {review.title && (
                      <p className="mt-2 text-[13.5px] font-medium text-espresso">{review.title}</p>
                    )}
                    <p className="mt-1 whitespace-pre-line text-[13.5px] leading-relaxed text-charcoal">
                      {review.body}
                    </p>
                  </CardBody>
                </Card>
              </li>
            ))}
          </ul>
        </section>
      )}
    </div>
  );
}
