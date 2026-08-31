"use client";

import * as React from "react";
import Image from "next/image";
import Link from "next/link";
import { ArrowRight } from "lucide-react";
import { Modal } from "@/components/ui/modal";
import { Skeleton } from "@/components/ui/skeleton";
import { Alert } from "@/components/ui/alert";
import { ProductPurchase } from "@/components/product/product-purchase";
import { truncate } from "@/lib/client-utils";
import type { QuickViewProduct } from "@/server/products";
import { cn } from "@/lib/utils";

/**
 * Quick view: pick a size and colour and add to the bag without leaving the
 * listing. The product is fetched on demand so listing pages stay light, and
 * the same purchase panel as the product page is reused, which means the same
 * stock and validation rules apply.
 */
export function QuickView({
  slug,
  open,
  onClose,
}: {
  slug: string | null;
  open: boolean;
  onClose: () => void;
}) {
  const [product, setProduct] = React.useState<QuickViewProduct | null>(null);
  const [status, setStatus] = React.useState<"idle" | "loading" | "error">("idle");

  // `slug` is null while closed, so this only fetches when the modal opens.
  // The state updates live inside the async callback rather than the effect
  // body, so nothing here changes a dependency and re-triggers the cleanup.
  React.useEffect(() => {
    if (!open || !slug) return;

    const controller = new AbortController();

    (async () => {
      setStatus("loading");
      setProduct(null);
      try {
        const response = await fetch(`/api/products/quick-view?slug=${encodeURIComponent(slug)}`, {
          signal: controller.signal,
        });
        if (!response.ok) throw new Error("Not found");
        const data = (await response.json()) as { product: QuickViewProduct | null };
        if (!data.product) throw new Error("Not found");
        setProduct(data.product);
        setStatus("idle");
      } catch (error) {
        if ((error as Error).name !== "AbortError") setStatus("error");
      }
    })();

    return () => controller.abort();
  }, [open, slug]);

  const [activeImage, setActiveImage] = React.useState(0);
  const [lastProductId, setLastProductId] = React.useState<string | null>(null);
  if (product && lastProductId !== product.id) {
    setLastProductId(product.id);
    setActiveImage(0);
  }

  return (
    <Modal open={open} onClose={onClose} title="Quick view" side="center" className="max-w-3xl">
      <div className="p-5 sm:p-6">
        {status === "error" && (
          <Alert tone="danger" title="Could not load this product">
            Please try again, or open the full product page.
          </Alert>
        )}

        {status === "loading" && (
          <div className="grid gap-6 sm:grid-cols-2">
            <Skeleton className="aspect-3/4 w-full" />
            <div className="space-y-3">
              <Skeleton className="h-3 w-1/4" />
              <Skeleton className="h-6 w-3/4" />
              <Skeleton className="h-5 w-1/3" />
              <Skeleton className="h-16 w-full" />
              <Skeleton className="h-10 w-full" />
            </div>
          </div>
        )}

        {product && status === "idle" && (
          <div className="grid gap-6 sm:grid-cols-2 sm:gap-8">
            <div>
              <div className="relative aspect-3/4 w-full overflow-hidden bg-ivory-deep">
                <Image
                  key={product.images[activeImage]?.url}
                  src={product.images[activeImage]?.url ?? "/banners/og-default.svg"}
                  alt={product.images[activeImage]?.alt ?? product.name}
                  fill
                  sizes="(max-width: 640px) 100vw, 40vw"
                  className="animate-fade-in object-cover"
                />
              </div>

              {product.images.length > 1 && (
                <div className="mt-2.5 flex gap-2">
                  {product.images.map((image, index) => (
                    <button
                      key={image.url}
                      type="button"
                      onClick={() => setActiveImage(index)}
                      aria-label={`View image ${index + 1}`}
                      aria-current={index === activeImage}
                      className={cn(
                        "relative aspect-3/4 w-12 shrink-0 overflow-hidden border transition-colors",
                        index === activeImage ? "border-espresso" : "border-taupe hover:border-charcoal",
                      )}
                    >
                      <Image src={image.url} alt="" fill sizes="48px" className="object-cover" />
                    </button>
                  ))}
                </div>
              )}
            </div>

            <div>
              <p className="text-[11px] uppercase tracking-[0.14em] text-charcoal-light">
                {product.categoryName}
              </p>
              <h2 className="mt-1.5 text-[22px] leading-tight">{product.name}</h2>
              <p className="mt-3 text-[13.5px] leading-relaxed text-charcoal">
                {truncate(product.description, 180)}
              </p>

              <div className="mt-5">
                <ProductPurchase
                  productId={product.id}
                  productName={product.name}
                  price={product.price}
                  salePrice={product.salePrice}
                  variants={product.variants}
                  compact
                  onAdded={onClose}
                />
              </div>

              <Link
                href={`/products/${product.slug}`}
                onClick={onClose}
                className="link-underline mt-5 inline-flex min-h-6 items-center gap-1.5 text-[12px] font-medium uppercase tracking-[0.12em] text-espresso"
              >
                View full details
                <ArrowRight aria-hidden className="h-3.5 w-3.5" />
              </Link>
            </div>
          </div>
        )}
      </div>
    </Modal>
  );
}
