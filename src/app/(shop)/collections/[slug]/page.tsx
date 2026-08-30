import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { CatalogView } from "@/components/product/catalog-view";
import { PageHeader } from "@/components/layout/page-header";
import { getCategoryBySlug } from "@/server/categories";
import { getFilterOptions, listProducts, type ProductQuery } from "@/server/products";
import { baseQueryString, parseCatalogParams, type SearchParams } from "@/lib/catalog-params";
import { siteConfig } from "@/config/site";

/**
 * Virtual collections are not database categories — they are saved views over
 * the whole catalogue.
 */
const VIRTUAL_COLLECTIONS: Record<
  string,
  { title: string; eyebrow: string; description: string; query: Partial<ProductQuery> }
> = {
  "new-arrivals": {
    title: "New arrivals",
    eyebrow: "Just landed",
    description: "The most recent additions across every AMSAH collection.",
    query: { collection: "new-arrivals" },
  },
  sale: {
    title: "Sale",
    eyebrow: "Reduced",
    description: "Selected pieces at a reduced price, while stock lasts.",
    query: { collection: "sale" },
  },
  "best-sellers": {
    title: "Best sellers",
    eyebrow: "Customer favourites",
    description: "The pieces our customers come back for.",
    query: { collection: "best-sellers" },
  },
  featured: {
    title: "Featured",
    eyebrow: "Handpicked",
    description: "A short edit of the season's standout pieces.",
    query: { collection: "featured" },
  },
};

export async function generateMetadata({
  params,
}: {
  params: Promise<{ slug: string }>;
}): Promise<Metadata> {
  const { slug } = await params;
  const virtual = VIRTUAL_COLLECTIONS[slug];

  if (virtual) {
    return {
      title: virtual.title,
      description: virtual.description,
      alternates: { canonical: `/collections/${slug}` },
      openGraph: { title: `${virtual.title} | ${siteConfig.name}`, description: virtual.description },
    };
  }

  const category = await getCategoryBySlug(slug);
  if (!category) return { title: "Collection not found" };

  const description =
    category.description ?? `Shop the AMSAH ${category.name.toLowerCase()} collection.`;

  return {
    title: category.name,
    description,
    alternates: { canonical: `/collections/${slug}` },
    openGraph: {
      title: `${category.name} | ${siteConfig.name}`,
      description,
      images: category.imageUrl ? [{ url: category.imageUrl }] : undefined,
    },
  };
}

export default async function CollectionPage({
  params,
  searchParams,
}: {
  params: Promise<{ slug: string }>;
  searchParams: Promise<SearchParams>;
}) {
  const [{ slug }, rawSearch] = await Promise.all([params, searchParams]);
  const virtual = VIRTUAL_COLLECTIONS[slug];
  const category = virtual ? null : await getCategoryBySlug(slug);

  if (!virtual && !category) notFound();

  const defaults: Partial<ProductQuery> = virtual
    ? virtual.query
    : category!.parentId
      ? { subcategory: category!.slug }
      : { category: category!.slug };

  const query = parseCatalogParams(rawSearch, defaults);

  const [result, options] = await Promise.all([
    listProducts(query),
    getFilterOptions({
      category: query.category,
      collection: query.collection,
    }),
  ]);

  const subcategories =
    category?.children.map((child) => ({
      name: child.name,
      // Product URLs use the short form of a subcategory slug.
      slug: child.slug.replace(`${category.slug}-`, ""),
    })) ?? [];

  const breadcrumbs = virtual
    ? [{ label: "Shop", href: "/shop" }, { label: virtual.title }]
    : category!.parentId
      ? [{ label: "Shop", href: "/shop" }, { label: category!.name }]
      : [{ label: category!.name }];

  return (
    <>
      <PageHeader
        eyebrow={virtual?.eyebrow ?? "Collection"}
        title={virtual?.title ?? category!.name}
        description={virtual?.description ?? category!.description ?? undefined}
        breadcrumbs={breadcrumbs}
      />

      <div className="container-amsah pb-20 pt-8 sm:pt-10">
        <CatalogView
          result={result}
          baseQuery={baseQueryString(rawSearch)}
          filterOptions={{ ...options, subcategories }}
          emptyTitle={`Nothing in ${virtual?.title ?? category!.name} matches those filters`}
        />
      </div>
    </>
  );
}
