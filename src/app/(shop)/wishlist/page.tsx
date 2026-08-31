import type { Metadata } from "next";
import Link from "next/link";
import { Heart } from "lucide-react";
import { PageHeader } from "@/components/layout/page-header";
import { ProductGrid } from "@/components/product/product-grid";
import { EmptyState } from "@/components/ui/empty-state";
import { ButtonLink } from "@/components/ui/button";
import { Alert } from "@/components/ui/alert";
import { GuestWishlist } from "@/components/product/guest-wishlist";
import { getCurrentUser } from "@/lib/auth";
import { getWishlist } from "@/server/wishlist";

export const metadata: Metadata = {
  title: "Wishlist",
  description: "Pieces you have saved from the AMSAH collection.",
  robots: { index: false, follow: false },
};

export default async function WishlistPage() {
  const user = await getCurrentUser();

  // Guests keep their wishlist in the browser, so it is rendered client-side.
  if (!user) {
    return (
      <>
        <PageHeader title="Wishlist" breadcrumbs={[{ label: "Wishlist" }]} />
        <div className="container-amsah py-10 sm:py-14">
          <Alert tone="info" className="mb-8">
            Your wishlist is saved in this browser.{" "}
            <Link
              href="/login?redirectTo=/wishlist"
              className="inline-flex min-h-6 items-center underline underline-offset-2"
            >
              Sign in
            </Link>{" "}
            to keep it across all your devices.
          </Alert>
          <GuestWishlist />
        </div>
      </>
    );
  }

  const products = await getWishlist();

  return (
    <>
      <PageHeader
        title="Wishlist"
        description={
          products.length > 0
            ? `${products.length} piece${products.length === 1 ? "" : "s"} saved.`
            : undefined
        }
        breadcrumbs={[{ label: "Wishlist" }]}
      />

      <div className="container-amsah py-10 sm:py-14">
        {products.length === 0 ? (
          <EmptyState
            icon={Heart}
            title="Nothing saved yet"
            description="Tap the heart on any product to save it here for later."
            action={<ButtonLink href="/shop">Browse the collection</ButtonLink>}
          />
        ) : (
          <ProductGrid products={products} priorityCount={4} />
        )}
      </div>
    </>
  );
}
