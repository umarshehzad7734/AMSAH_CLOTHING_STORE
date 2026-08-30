import { ProductGridSkeleton, Skeleton } from "@/components/ui/skeleton";

/** Shown while a storefront route's data is being fetched. */
export default function ShopLoading() {
  return (
    <div className="container-amsah py-12">
      <Skeleton className="h-4 w-40" />
      <Skeleton className="mt-5 h-9 w-72" />
      <Skeleton className="mt-3 h-4 w-96 max-w-full" />
      <div className="mt-12">
        <ProductGridSkeleton count={8} />
      </div>
    </div>
  );
}
