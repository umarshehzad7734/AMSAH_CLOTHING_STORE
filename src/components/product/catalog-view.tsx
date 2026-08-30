import { PackageSearch } from "lucide-react";
import { ProductGrid } from "@/components/product/product-grid";
import { FilterSidebar, type FilterOptions } from "@/components/product/filter-sidebar";
import { SortSelect } from "@/components/product/sort-select";
import { Pagination } from "@/components/product/pagination";
import { EmptyState } from "@/components/ui/empty-state";
import { ButtonLink } from "@/components/ui/button";
import type { ProductListResult } from "@/server/products";

/**
 * The shared listing layout used by /shop, /collections/[slug] and /search:
 * filter rail, sort control, result count, product grid and pagination.
 */
export function CatalogView({
  result,
  filterOptions,
  baseQuery,
  emptyTitle = "No products match those filters",
  emptyDescription = "Try removing a filter, or browse the full collection.",
}: {
  result: ProductListResult;
  filterOptions: FilterOptions;
  baseQuery: string;
  emptyTitle?: string;
  emptyDescription?: string;
}) {
  const { products, total, page, perPage, totalPages } = result;
  const from = total === 0 ? 0 : (page - 1) * perPage + 1;
  const to = Math.min(page * perPage, total);

  return (
    <div className="grid gap-8 lg:grid-cols-[220px_1fr] lg:gap-12 xl:grid-cols-[240px_1fr]">
      <FilterSidebar options={filterOptions} />

      <div className="min-w-0">
        <div className="mb-7 flex flex-col gap-3 border-b border-taupe pb-4 sm:flex-row sm:items-center sm:justify-between">
          <p className="text-[13px] text-charcoal" aria-live="polite">
            {total === 0
              ? "No products found"
              : `Showing ${from}–${to} of ${total} product${total === 1 ? "" : "s"}`}
          </p>
          <SortSelect />
        </div>

        {products.length === 0 ? (
          <EmptyState
            icon={PackageSearch}
            title={emptyTitle}
            description={emptyDescription}
            action={
              <ButtonLink href="/shop" variant="outline">
                Browse all products
              </ButtonLink>
            }
          />
        ) : (
          <>
            <ProductGrid products={products} priorityCount={4} />
            <Pagination page={page} totalPages={totalPages} baseQuery={baseQuery} />
          </>
        )}
      </div>
    </div>
  );
}
