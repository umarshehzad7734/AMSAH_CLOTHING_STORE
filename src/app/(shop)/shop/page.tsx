import type { Metadata } from "next";
import { CatalogView } from "@/components/product/catalog-view";
import { PageHeader } from "@/components/layout/page-header";
import { getFilterOptions, listProducts } from "@/server/products";
import { getCategoryTree } from "@/server/categories";
import { baseQueryString, parseCatalogParams, type SearchParams } from "@/lib/catalog-params";

export const metadata: Metadata = {
  title: "Shop All",
  description:
    "Browse the full AMSAH collection — unstitched suits, ready to wear, kurtis and clothing for girls, boys and kids.",
  alternates: { canonical: "/shop" },
};

export default async function ShopPage({
  searchParams,
}: {
  searchParams: Promise<SearchParams>;
}) {
  const params = await searchParams;
  const query = parseCatalogParams(params);

  const [result, options, categories] = await Promise.all([
    listProducts(query),
    getFilterOptions({ search: query.search }),
    getCategoryTree(),
  ]);

  return (
    <>
      <PageHeader
        eyebrow="The collection"
        title="Shop all"
        description="Every AMSAH piece in one place. Filter by category, size, colour and price."
        breadcrumbs={[{ label: "Shop" }]}
      />

      <div className="container-amsah pb-20">
        <CatalogView
          result={result}
          baseQuery={baseQueryString(params)}
          filterOptions={{
            ...options,
            subcategories: categories.map((category) => ({
              name: category.name,
              slug: category.slug,
            })),
          }}
        />
      </div>
    </>
  );
}
