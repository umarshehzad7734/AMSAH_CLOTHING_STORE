"use client";

import { useEffect } from "react";
import { Button, ButtonLink } from "@/components/ui/button";

/** Storefront error boundary — never shows a raw stack trace to a customer. */
export default function ShopError({
  error,
  reset,
}: {
  error: Error & { digest?: string };
  reset: () => void;
}) {
  useEffect(() => {
    // In production this is where an error reporting service would be called.
    console.error(error);
  }, [error]);

  return (
    <div className="container-amsah flex min-h-[55vh] flex-col items-center justify-center py-20 text-center">
      <p className="eyebrow mb-3">Something went wrong</p>
      <h1 className="text-[30px]">We could not load this page</h1>
      <p className="mt-3 max-w-md text-[14px] text-charcoal">
        Sorry about that. Try again in a moment, or head back to the shop — your bag is safe.
      </p>
      {error.digest && (
        <p className="mt-3 text-[12px] text-charcoal-light">Reference: {error.digest}</p>
      )}
      <div className="mt-7 flex flex-wrap justify-center gap-3">
        <Button onClick={reset}>Try again</Button>
        <ButtonLink href="/shop" variant="outline">
          Back to shop
        </ButtonLink>
      </div>
    </div>
  );
}
