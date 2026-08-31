"use client";

import * as React from "react";
import { Heart } from "lucide-react";
import { ProductGrid } from "@/components/product/product-grid";
import { ProductGridSkeleton } from "@/components/ui/skeleton";
import { EmptyState } from "@/components/ui/empty-state";
import { ButtonLink } from "@/components/ui/button";
import { useWishlist } from "@/components/providers/wishlist-provider";
import type { ProductCardData } from "@/server/products";

/**
 * A guest's wishlist lives in localStorage, so the product records are
 * fetched by id once the ids are known in the browser.
 */
export function GuestWishlist() {
  const { ids } = useWishlist();
  const [products, setProducts] = React.useState<ProductCardData[] | null>(null);

  const key = [...ids].sort().join(",");

  // An empty wishlist needs no request at all, so it resolves during render.
  const [lastKey, setLastKey] = React.useState(key);
  if (lastKey !== key) {
    setLastKey(key);
    if (!key) setProducts([]);
  }

  React.useEffect(() => {
    if (!key) return;
    let cancelled = false;

    (async () => {
      try {
        const response = await fetch(`/api/products/by-ids?ids=${encodeURIComponent(key)}`);
        const data = (await response.json()) as { products: ProductCardData[] };
        if (!cancelled) setProducts(data.products ?? []);
      } catch {
        if (!cancelled) setProducts([]);
      }
    })();

    return () => {
      cancelled = true;
    };
  }, [key]);

  if (products === null) return <ProductGridSkeleton count={4} />;

  if (products.length === 0) {
    return (
      <EmptyState
        icon={Heart}
        title="Nothing saved yet"
        description="Tap the heart on any product to save it here for later."
        action={<ButtonLink href="/shop">Browse the collection</ButtonLink>}
      />
    );
  }

  return <ProductGrid products={products} priorityCount={4} />;
}
