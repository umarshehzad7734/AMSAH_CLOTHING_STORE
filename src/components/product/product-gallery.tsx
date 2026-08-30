"use client";

import * as React from "react";
import Image from "next/image";
import { ChevronLeft, ChevronRight, ZoomIn } from "lucide-react";
import { cn } from "@/lib/utils";

type GalleryImage = { url: string; alt: string };

/**
 * Product image gallery: thumbnail rail, keyboard-navigable main image and a
 * hover/click zoom that follows the pointer.
 */
export function ProductGallery({ images, productName }: { images: GalleryImage[]; productName: string }) {
  const [index, setIndex] = React.useState(0);
  const [zoomed, setZoomed] = React.useState(false);
  const [origin, setOrigin] = React.useState({ x: 50, y: 50 });

  const safeImages = images.length
    ? images
    : [{ url: "/banners/og-default.svg", alt: `${productName} — image coming soon` }];
  const current = safeImages[Math.min(index, safeImages.length - 1)];

  const go = React.useCallback(
    (direction: 1 | -1) =>
      setIndex((i) => (i + direction + safeImages.length) % safeImages.length),
    [safeImages.length],
  );

  const onPointerMove = (event: React.MouseEvent<HTMLDivElement>) => {
    if (!zoomed) return;
    const rect = event.currentTarget.getBoundingClientRect();
    setOrigin({
      x: ((event.clientX - rect.left) / rect.width) * 100,
      y: ((event.clientY - rect.top) / rect.height) * 100,
    });
  };

  return (
    <div className="flex flex-col-reverse gap-3 sm:flex-row sm:gap-4">
      {safeImages.length > 1 && (
        <div
          role="group"
          aria-label={`${productName} images`}
          className="no-scrollbar flex gap-2.5 overflow-x-auto sm:w-20 sm:flex-col sm:overflow-visible"
        >
          {safeImages.map((image, i) => (
            <button
              key={image.url}
              type="button"
              onClick={() => setIndex(i)}
              aria-label={`View image ${i + 1} of ${safeImages.length}`}
              aria-current={i === index}
              className={cn(
                "relative aspect-3/4 w-16 shrink-0 overflow-hidden border transition-colors sm:w-full",
                i === index ? "border-espresso" : "border-taupe hover:border-charcoal",
              )}
            >
              <Image src={image.url} alt="" fill sizes="80px" className="object-cover" />
            </button>
          ))}
        </div>
      )}

      <div className="relative min-w-0 flex-1">
        <div
          onMouseMove={onPointerMove}
          onMouseLeave={() => setZoomed(false)}
          onClick={() => setZoomed((z) => !z)}
          className={cn(
            "relative aspect-3/4 w-full overflow-hidden bg-white",
            zoomed ? "cursor-zoom-out" : "cursor-zoom-in",
          )}
        >
          <Image
            key={current.url}
            src={current.url}
            alt={current.alt}
            fill
            priority
            sizes="(max-width: 1024px) 100vw, 45vw"
            className={cn(
              "animate-fade-in object-cover transition-transform duration-500 ease-[cubic-bezier(0.22,0.61,0.36,1)]",
              zoomed && "scale-[2]",
            )}
            style={zoomed ? { transformOrigin: `${origin.x}% ${origin.y}%` } : undefined}
          />

          {!zoomed && (
            <span className="pointer-events-none absolute bottom-3 right-3 flex items-center gap-1.5 bg-white/90 px-2.5 py-1.5 text-[11px] uppercase tracking-[0.1em] text-charcoal">
              <ZoomIn aria-hidden className="h-3.5 w-3.5" />
              Zoom
            </span>
          )}
        </div>

        {safeImages.length > 1 && (
          <>
            <GalleryArrow direction={-1} onClick={() => go(-1)} />
            <GalleryArrow direction={1} onClick={() => go(1)} />
            <p className="mt-2 text-center text-[12px] text-charcoal-light sm:hidden">
              {index + 1} / {safeImages.length}
            </p>
          </>
        )}
      </div>
    </div>
  );
}

function GalleryArrow({ direction, onClick }: { direction: 1 | -1; onClick: () => void }) {
  const Icon = direction === -1 ? ChevronLeft : ChevronRight;
  return (
    <button
      type="button"
      onClick={onClick}
      aria-label={direction === -1 ? "Previous image" : "Next image"}
      className={cn(
        "absolute top-1/2 flex h-9 w-9 -translate-y-1/2 items-center justify-center rounded-full",
        "border border-taupe bg-white/95 text-espresso shadow-[var(--shadow-soft)] transition-opacity hover:bg-white",
        direction === -1 ? "left-3" : "right-3",
      )}
    >
      <Icon aria-hidden className="h-4 w-4" />
    </button>
  );
}
