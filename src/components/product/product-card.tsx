"use client";

import * as React from "react";
import Image from "next/image";
import Link from "next/link";
import { Eye, Heart } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { Price } from "@/components/ui/price";
import { useWishlist } from "@/components/providers/wishlist-provider";
import { cn, discountPercent } from "@/lib/utils";
import type { ProductCardData } from "@/server/products";
import { QuickView } from "@/components/product/quick-view";

export function ProductCard({
  product,
  priority = false,
  className,
}: {
  product: ProductCardData;
  /** Set on above-the-fold cards so their image is preloaded. */
  priority?: boolean;
  className?: string;
}) {
  const { has, toggle } = useWishlist();
  const [pending, startTransition] = React.useTransition();
  const [quickViewOpen, setQuickViewOpen] = React.useState(false);

  const saved = has(product.id);
  const soldOut = product.totalStock <= 0;
  const percent = discountPercent(product.price, product.salePrice);
  const primary = product.images[0];
  const secondary = product.images[1];

  return (
    <article className={cn("group relative flex flex-col", className)}>
      <div className="relative overflow-hidden bg-white">
        <Link
          href={`/products/${product.slug}`}
          className="block focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-espresso"
          aria-label={product.name}
        >
          <div className="relative aspect-3/4 w-full">
            <Image
              src={primary.url}
              alt={primary.alt}
              fill
              sizes="(max-width: 640px) 50vw, (max-width: 1024px) 33vw, 25vw"
              priority={priority}
              className={cn(
                "object-cover transition-all duration-700 ease-[cubic-bezier(0.22,0.61,0.36,1)]",
                secondary ? "group-hover:opacity-0" : "group-hover:scale-[1.03]",
                soldOut && "opacity-70",
              )}
            />
            {secondary && (
              <Image
                src={secondary.url}
                alt=""
                aria-hidden
                fill
                sizes="(max-width: 640px) 50vw, (max-width: 1024px) 33vw, 25vw"
                className="object-cover opacity-0 transition-opacity duration-700 ease-[cubic-bezier(0.22,0.61,0.36,1)] group-hover:opacity-100"
              />
            )}
          </div>
        </Link>

        {/* Badges */}
        <div className="pointer-events-none absolute left-3 top-3 flex flex-col items-start gap-1.5">
          {soldOut && <Badge tone="neutral">Sold out</Badge>}
          {!soldOut && percent > 0 && <Badge tone="sale">{percent}% off</Badge>}
          {!soldOut && percent === 0 && product.isNewArrival && <Badge tone="new">New</Badge>}
          {!soldOut && percent === 0 && !product.isNewArrival && product.isBestSeller && (
            <Badge tone="gold">Best seller</Badge>
          )}
        </div>

        <button
          type="button"
          onClick={() => startTransition(() => void toggle(product.id, product.name))}
          disabled={pending}
          aria-pressed={saved}
          aria-label={saved ? `Remove ${product.name} from wishlist` : `Save ${product.name} to wishlist`}
          className={cn(
            "absolute right-3 top-3 flex h-9 w-9 items-center justify-center rounded-full",
            "bg-white/90 backdrop-blur-sm transition-all duration-300",
            "hover:bg-white focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-espresso",
            "opacity-100 sm:opacity-0 sm:group-hover:opacity-100 sm:focus-visible:opacity-100",
            saved && "sm:opacity-100",
          )}
        >
          <Heart
            aria-hidden
            className={cn("h-4 w-4 transition-colors", saved ? "fill-rose text-rose" : "text-espresso")}
          />
        </button>

        {!soldOut && (
          <button
            type="button"
            onClick={() => setQuickViewOpen(true)}
            className={cn(
              "absolute inset-x-3 bottom-3 hidden items-center justify-center gap-2 bg-white/95 py-2.5",
              "text-[11px] font-medium uppercase tracking-[0.12em] text-espresso backdrop-blur-sm",
              "transition-all duration-300 hover:bg-white sm:flex",
              "translate-y-2 opacity-0 group-hover:translate-y-0 group-hover:opacity-100",
              "focus-visible:translate-y-0 focus-visible:opacity-100",
            )}
          >
            <Eye aria-hidden className="h-3.5 w-3.5" />
            Quick view
          </button>
        )}
      </div>

      <div className="mt-3.5 flex flex-col gap-1">
        <p className="text-[11px] uppercase tracking-[0.12em] text-charcoal-light">
          {product.categoryName}
        </p>
        <h3 className="font-sans text-[14px] font-normal leading-snug">
          <Link
            href={`/products/${product.slug}`}
            className="link-underline inline-flex min-h-6 items-center text-espresso transition-colors hover:text-charcoal"
          >
            {product.name}
          </Link>
        </h3>
        <Price price={product.price} salePrice={product.salePrice} size="sm" className="mt-0.5" />
      </div>

      <QuickView
        slug={quickViewOpen ? product.slug : null}
        open={quickViewOpen}
        onClose={() => setQuickViewOpen(false)}
      />
    </article>
  );
}
