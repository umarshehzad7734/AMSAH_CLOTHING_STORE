import type { Metadata } from "next";
import { Search as SearchIcon } from "lucide-react";
import { CatalogView } from "@/components/product/catalog-view";
import { PageHeader } from "@/components/layout/page-header";
import { EmptyState } from "@/components/ui/empty-state";
import { ButtonLink } from "@/components/ui/button";
import { SearchForm } from "@/components/product/search-form";
import { getFilterOptions, listProducts } from "@/server/products";
import { baseQueryString, parseCatalogParams, type SearchParams } from "@/lib/catalog-params";

export const metadata: Metadata = {
  title: "Search",
  description: "Search the AMSAH collection by product name, SKU, colour or category.",
  // Search result pages should not be indexed.
  robots: { index: false, follow: true },
};

export default async function SearchPage({
  searchParams,
}: {
  searchParams: Promise<SearchParams>;
}) {
  const params = await searchParams;
  const term = (Array.isArray(params.q) ? params.q[0] : params.q)?.trim() ?? "";
  const query = parseCatalogParams(params);

  const hasTerm = term.length > 0;
  const [result, options] = hasTerm
    ? await Promise.all([listProducts(query), getFilterOptions({ search: term })])
    : [null, null];

  return (
    <>
      <PageHeader
        eyebrow="Search"
        title={hasTerm ? `Results for “${term}”` : "Search products"}
        description={
          hasTerm && result
            ? `${result.total} product${result.total === 1 ? "" : "s"} found.`
            : "Search by product name, SKU, colour, fabric or category."
        }
        breadcrumbs={[{ label: "Search" }]}
      >
        <div className="mt-6 max-w-lg">
          <SearchForm defaultValue={term} />
        </div>
      </PageHeader>

      <div className="container-amsah pb-20 pt-8 sm:pt-10">
        {!hasTerm || !result || !options ? (
          <EmptyState
            icon={SearchIcon}
            title="What are you looking for?"
            description="Type a product name, colour, fabric or SKU above to search the collection."
            action={
              <ButtonLink href="/shop" variant="outline">
                Browse all products
              </ButtonLink>
            }
          />
        ) : (
          <CatalogView
            result={result}
            baseQuery={baseQueryString(params)}
            filterOptions={{ ...options, subcategories: [] }}
            emptyTitle={`No products match “${term}”`}
            emptyDescription="Check the spelling, try a shorter word, or browse the full collection."
          />
        )}
      </div>
    </>
  );
}
