import type { Metadata } from "next";
import { notFound } from "next/navigation";
import Link from "next/link";
import { RefreshCw, Ruler, Truck } from "lucide-react";
import { ProductGallery } from "@/components/product/product-gallery";
import { ProductPurchase } from "@/components/product/product-purchase";
import { ProductAccordion } from "@/components/product/product-accordion";
import { ProductReviews, RatingSummaryLine } from "@/components/product/product-reviews";
import { WhatsAppEnquiry } from "@/components/product/whatsapp-enquiry";
import { ProductGrid } from "@/components/product/product-grid";
import { Breadcrumbs } from "@/components/layout/page-header";
import { SectionHeading } from "@/components/ui/section";
import { Badge } from "@/components/ui/badge";
import { getProductBySlug, getRelatedProducts, getAllProductSlugs } from "@/server/products";
import { getProductReviews, getReviewEligibility } from "@/server/reviews";
import { getCurrentUser } from "@/lib/auth";
import { commerceConfig, siteConfig } from "@/config/site";
import { effectivePrice, formatPrice } from "@/lib/utils";

export const revalidate = 300;

export async function generateStaticParams() {
  // This runs during the production build. If the database is not reachable at
  // build time — common on hosting platforms where migrations run separately —
  // fall back to rendering every product on demand rather than failing the
  // whole deploy.
  try {
    const products = await getAllProductSlugs();
    return products.slice(0, 50).map(({ slug }) => ({ slug }));
  } catch (error) {
    console.warn(
      "Could not read products for generateStaticParams; product pages will render on demand.",
      error instanceof Error ? error.message : error,
    );
    return [];
  }
}

export async function generateMetadata({
  params,
}: {
  params: Promise<{ slug: string }>;
}): Promise<Metadata> {
  const { slug } = await params;
  const product = await getProductBySlug(slug);
  if (!product) return { title: "Product not found" };

  const description = product.description.slice(0, 160);

  return {
    title: product.name,
    description,
    alternates: { canonical: `/products/${product.slug}` },
    openGraph: {
      type: "website",
      title: `${product.name} | ${siteConfig.name}`,
      description,
      url: `${siteConfig.url}/products/${product.slug}`,
      images: product.images.map((image) => ({ url: image.url, alt: image.alt })),
    },
  };
}

export default async function ProductPage({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params;
  const product = await getProductBySlug(slug);
  if (!product) notFound();

  const user = await getCurrentUser();
  const [related, { reviews, summary }, eligibility] = await Promise.all([
    getRelatedProducts(product.id, product.categoryId, 4),
    getProductReviews(product.id),
    getReviewEligibility(product.id, user?.id ?? null),
  ]);

  const totalStock = product.variants.reduce((sum, v) => sum + v.stock, 0);
  const price = effectivePrice(product.price, product.salePrice);
  const detailLines = (product.details ?? "").split("|").map((line) => line.trim()).filter(Boolean);

  // Structured data helps search engines show price and availability.
  const jsonLd = {
    "@context": "https://schema.org",
    "@type": "Product",
    name: product.name,
    description: product.description,
    sku: product.sku,
    image: product.images.map((image) => `${siteConfig.url}${image.url}`),
    brand: { "@type": "Brand", name: siteConfig.name },
    category: product.category.name,
    offers: {
      "@type": "Offer",
      url: `${siteConfig.url}/products/${product.slug}`,
      priceCurrency: commerceConfig.currency,
      price: String(price),
      availability:
        totalStock > 0
          ? "https://schema.org/InStock"
          : "https://schema.org/OutOfStock",
      itemCondition: "https://schema.org/NewCondition",
    },
    ...(summary.count > 0 && {
      aggregateRating: {
        "@type": "AggregateRating",
        ratingValue: summary.average.toFixed(1),
        reviewCount: summary.count,
        bestRating: "5",
        worstRating: "1",
      },
    }),
  };

  return (
    <>
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd) }}
      />

      <div className="container-amsah py-6 sm:py-8">
        <Breadcrumbs
          items={[
            { label: "Shop", href: "/shop" },
            { label: product.category.name, href: `/collections/${product.category.slug}` },
            { label: product.name },
          ]}
        />
      </div>

      <div className="container-amsah pb-16">
        <div className="grid gap-10 lg:grid-cols-2 lg:gap-14 xl:gap-20">
          <ProductGallery images={product.images} productName={product.name} />

          <div className="lg:sticky lg:top-24 lg:self-start">
            <div className="mb-5">
              <div className="mb-3 flex flex-wrap items-center gap-2">
                <Link
                  href={`/collections/${product.category.slug}`}
                  className="inline-flex min-h-6 items-center text-[11px] uppercase tracking-[0.14em] text-charcoal-light hover:text-espresso"
                >
                  {product.category.name}
                </Link>
                {product.isNewArrival && <Badge tone="new">New</Badge>}
                {product.isBestSeller && <Badge tone="gold">Best seller</Badge>}
              </div>
              <h1 className="text-[30px] sm:text-[36px]">{product.name}</h1>
              {summary.count > 0 && (
                <a href="#reviews" className="mt-2.5 inline-block">
                  <RatingSummaryLine summary={summary} />
                </a>
              )}
              <p className="mt-2 text-[12px] text-charcoal-light">SKU: {product.sku}</p>
            </div>

            <ProductPurchase
              productId={product.id}
              productName={product.name}
              price={product.price}
              salePrice={product.salePrice}
              variants={product.variants.map((variant) => ({
                id: variant.id,
                size: variant.size,
                color: variant.color,
                colorHex: variant.colorHex,
                stock: variant.stock,
                priceDiff: variant.priceDiff,
              }))}
            />

            <div className="mt-6">
              <WhatsAppEnquiry productName={product.name} />
            </div>

            <div className="mt-8">
              <ProductAccordion
                items={[
                  {
                    id: "description",
                    title: "Description",
                    defaultOpen: true,
                    content: <p>{product.description}</p>,
                  },
                  ...(detailLines.length > 0
                    ? [
                        {
                          id: "details",
                          title: "Details & care",
                          content: (
                            <ul className="list-disc space-y-1 pl-4">
                              {detailLines.map((line) => (
                                <li key={line}>{line}</li>
                              ))}
                            </ul>
                          ),
                        },
                      ]
                    : []),
                  {
                    id: "sizing",
                    title: "Sizing",
                    content: (
                      <div className="space-y-2">
                        <p className="flex items-start gap-2">
                          <Ruler aria-hidden className="mt-0.5 h-4 w-4 shrink-0 text-charcoal-light" />
                          Measurements for every size are on the{" "}
                          <Link href="/size-guide" className="underline underline-offset-2">
                            size guide
                          </Link>
                          .
                        </p>
                        <p>Unsure between two sizes? Message us and we will help you choose.</p>
                      </div>
                    ),
                  },
                  {
                    id: "delivery",
                    title: "Delivery",
                    content: (
                      <div className="space-y-2">
                        <p className="flex items-start gap-2">
                          <Truck aria-hidden className="mt-0.5 h-4 w-4 shrink-0 text-charcoal-light" />
                          Delivered in {commerceConfig.estimatedDeliveryDays.min}–
                          {commerceConfig.estimatedDeliveryDays.max} working days across Pakistan.
                        </p>
                        <p>
                          Delivery is {formatPrice(commerceConfig.shippingFlatRate)}, and free on orders
                          over {formatPrice(commerceConfig.freeShippingThreshold)}.
                        </p>
                        <Link href="/shipping-policy" className="inline-block underline underline-offset-2">
                          Read the full shipping policy
                        </Link>
                      </div>
                    ),
                  },
                  {
                    id: "returns",
                    title: "Returns & exchange",
                    content: (
                      <div className="space-y-2">
                        <p className="flex items-start gap-2">
                          <RefreshCw aria-hidden className="mt-0.5 h-4 w-4 shrink-0 text-charcoal-light" />
                          Exchange anything unworn, unwashed and with tags attached within 7 days of
                          delivery.
                        </p>
                        <Link href="/returns-policy" className="inline-block underline underline-offset-2">
                          Read the full returns policy
                        </Link>
                      </div>
                    ),
                  },
                  {
                    id: "reviews",
                    title: `Reviews${summary.count ? ` (${summary.count})` : ""}`,
                    defaultOpen: summary.count > 0,
                    content: (
                      <ProductReviews
                        productId={product.id}
                        productSlug={product.slug}
                        reviews={reviews}
                        summary={summary}
                        canReview={eligibility.canReview}
                        reason={eligibility.reason}
                        existingReview={eligibility.existingReview}
                      />
                    ),
                  },
                ]}
              />
            </div>
          </div>
        </div>
      </div>

      {related.length > 0 && (
        <section className="border-t border-taupe bg-white py-14 sm:py-20">
          <div className="container-amsah">
            <SectionHeading
              eyebrow="You may also like"
              title={`More from ${product.category.name}`}
              href={`/collections/${product.category.slug}`}
              align="left"
            />
            <ProductGrid products={related} />
          </div>
        </section>
      )}
    </>
  );
}
