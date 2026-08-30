"use client";

import * as React from "react";
import { ChevronLeft, ChevronRight } from "lucide-react";
import { ProductCard } from "@/components/product/product-card";
import type { ProductCardData } from "@/server/products";
import { cn } from "@/lib/utils";

/**
 * Horizontally scrolling product rail used on the homepage. Scroll-snap does
 * the work; the arrows are progressive enhancement for pointer users.
 */
export function ProductCarousel({ products }: { products: ProductCardData[] }) {
  const railRef = React.useRef<HTMLDivElement>(null);
  const [canScrollLeft, setCanScrollLeft] = React.useState(false);
  const [canScrollRight, setCanScrollRight] = React.useState(true);

  const updateArrows = React.useCallback(() => {
    const el = railRef.current;
    if (!el) return;
    setCanScrollLeft(el.scrollLeft > 8);
    setCanScrollRight(el.scrollLeft + el.clientWidth < el.scrollWidth - 8);
  }, []);

  React.useEffect(() => {
    updateArrows();
    const el = railRef.current;
    if (!el) return;
    el.addEventListener("scroll", updateArrows, { passive: true });
    window.addEventListener("resize", updateArrows);
    return () => {
      el.removeEventListener("scroll", updateArrows);
      window.removeEventListener("resize", updateArrows);
    };
  }, [updateArrows]);

  const scrollBy = (direction: 1 | -1) => {
    const el = railRef.current;
    if (!el) return;
    el.scrollBy({ left: direction * Math.round(el.clientWidth * 0.8), behavior: "smooth" });
  };

  if (products.length === 0) return null;

  return (
    <div className="relative">
      <div
        ref={railRef}
        className="no-scrollbar -mx-4 flex snap-x snap-mandatory gap-4 overflow-x-auto px-4 pb-2 sm:-mx-6 sm:gap-6 sm:px-6"
      >
        {products.map((product) => (
          <div
            key={product.id}
            className="w-[calc(50%-0.5rem)] shrink-0 snap-start sm:w-[calc(33.333%-1rem)] lg:w-[calc(25%-1.125rem)]"
          >
            <ProductCard product={product} />
          </div>
        ))}
      </div>

      {[-1, 1].map((direction) => {
        const enabled = direction === -1 ? canScrollLeft : canScrollRight;
        const Icon = direction === -1 ? ChevronLeft : ChevronRight;
        return (
          <button
            key={direction}
            type="button"
            onClick={() => scrollBy(direction as 1 | -1)}
            disabled={!enabled}
            aria-label={direction === -1 ? "Scroll left" : "Scroll right"}
            className={cn(
              "absolute top-[38%] hidden h-10 w-10 items-center justify-center rounded-full border border-taupe bg-white/95",
              "shadow-[var(--shadow-soft)] transition-opacity duration-300 lg:flex",
              direction === -1 ? "-left-4" : "-right-4",
              enabled ? "opacity-100" : "pointer-events-none opacity-0",
            )}
          >
            <Icon aria-hidden className="h-4 w-4 text-espresso" />
          </button>
        );
      })}
    </div>
  );
}
