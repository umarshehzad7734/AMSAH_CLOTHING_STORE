import type { Metadata } from "next";
import Link from "next/link";
import Image from "next/image";
import { Plus } from "lucide-react";
import { requireAdmin } from "@/lib/auth";
import { listAdminProducts, LOW_STOCK_THRESHOLD } from "@/server/admin";
import { getAllCategories } from "@/server/categories";
import { AdminPageHeader, AdminTable, Td, Th } from "@/components/admin/admin-ui";
import { AdminFilters } from "@/components/admin/admin-filters";
import { ButtonLink } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Pagination } from "@/components/product/pagination";
import { baseQueryString, type SearchParams } from "@/lib/catalog-params";
import { formatPrice } from "@/lib/utils";
import type { ProductStatus } from "@/generated/prisma";

export const metadata: Metadata = { title: "Products" };
export const dynamic = "force-dynamic";

const STATUSES: ProductStatus[] = ["DRAFT", "ACTIVE", "ARCHIVED"];

export default async function AdminProductsPage({
  searchParams,
}: {
  searchParams: Promise<SearchParams>;
}) {
  await requireAdmin();
  const params = await searchParams;

  const statusParam = typeof params.status === "string" ? params.status : undefined;
  const stockParam = typeof params.stock === "string" ? params.stock : undefined;

  const [result, categories] = await Promise.all([
    listAdminProducts({
      search: typeof params.q === "string" ? params.q : undefined,
      status: STATUSES.includes(statusParam as ProductStatus)
        ? (statusParam as ProductStatus)
        : undefined,
      categoryId: typeof params.categoryId === "string" ? params.categoryId : undefined,
      stock: stockParam === "low" || stockParam === "out" ? stockParam : undefined,
      page: Number(params.page ?? 1) || 1,
    }),
    getAllCategories(),
  ]);

  return (
    <>
      <AdminPageHeader
        title="Products"
        description={`${result.total} product${result.total === 1 ? "" : "s"} in the catalogue.`}
        action={
          <ButtonLink href="/admin/products/new">
            <Plus aria-hidden className="h-3.5 w-3.5" />
            Add product
          </ButtonLink>
        }
      />

      <AdminFilters
        searchPlaceholder="Search by name, SKU or slug"
        selects={[
          {
            name: "status",
            label: "Status",
            options: [
              { value: "", label: "All statuses" },
              ...STATUSES.map((s) => ({ value: s, label: s.charAt(0) + s.slice(1).toLowerCase() })),
            ],
          },
          {
            name: "categoryId",
            label: "Category",
            options: [
              { value: "", label: "All categories" },
              ...categories.map((category) => ({
                value: category.id,
                label: category.parent ? `${category.parent.name} › ${category.name}` : category.name,
              })),
            ],
          },
          {
            name: "stock",
            label: "Stock",
            options: [
              { value: "", label: "Any stock" },
              { value: "low", label: `Low (≤ ${LOW_STOCK_THRESHOLD})` },
              { value: "out", label: "Out of stock" },
            ],
          },
        ]}
      />

      <div className="mt-5">
        <AdminTable
          head={
            <>
              <Th>Product</Th>
              <Th>Category</Th>
              <Th>Price</Th>
              <Th>Stock</Th>
              <Th>Status</Th>
              <Th>Flags</Th>
            </>
          }
          empty={
            result.products.length === 0 ? (
              <p className="px-4 py-10 text-center text-[13px] text-charcoal">
                No products match those filters.
              </p>
            ) : undefined
          }
        >
          {result.products.map((product) => (
            <tr key={product.id} className="hover:bg-ivory">
              <Td>
                <div className="flex items-center gap-3">
                  <span className="relative h-14 w-11 shrink-0 overflow-hidden bg-ivory-deep">
                    {product.images[0] && (
                      <Image src={product.images[0].url} alt="" fill sizes="44px" className="object-cover" />
                    )}
                  </span>
                  <span className="min-w-0">
                    <Link
                      href={`/admin/products/${product.id}`}
                      className="block truncate font-medium text-espresso underline-offset-2 hover:underline"
                    >
                      {product.name}
                    </Link>
                    <span className="block text-[12px] text-charcoal-light">{product.sku}</span>
                  </span>
                </div>
              </Td>
              <Td>
                {product.category.name}
                {product.subcategory && (
                  <span className="block text-[12px] text-charcoal-light">{product.subcategory.name}</span>
                )}
              </Td>
              <Td>
                <span className="text-espresso">
                  {formatPrice(product.salePrice ?? product.price)}
                </span>
                {product.salePrice && (
                  <span className="block text-[12px] text-charcoal-light line-through">
                    {formatPrice(product.price)}
                  </span>
                )}
              </Td>
              <Td>
                <span
                  className={
                    product.totalStock === 0
                      ? "text-danger"
                      : product.totalStock <= LOW_STOCK_THRESHOLD
                        ? "text-warning"
                        : "text-espresso"
                  }
                >
                  {product.totalStock}
                </span>
                <span className="block text-[12px] text-charcoal-light">
                  {product.variantCount} variant{product.variantCount === 1 ? "" : "s"}
                </span>
              </Td>
              <Td>
                <Badge
                  tone={
                    product.status === "ACTIVE"
                      ? "success"
                      : product.status === "DRAFT"
                        ? "warning"
                        : "neutral"
                  }
                >
                  {product.status.charAt(0) + product.status.slice(1).toLowerCase()}
                </Badge>
              </Td>
              <Td>
                <div className="flex flex-wrap gap-1">
                  {product.isFeatured && <Badge tone="gold">Featured</Badge>}
                  {product.isNewArrival && <Badge tone="new">New</Badge>}
                  {product.isBestSeller && <Badge tone="neutral">Best</Badge>}
                </div>
              </Td>
            </tr>
          ))}
        </AdminTable>

        <Pagination
          page={result.page}
          totalPages={result.totalPages}
          baseQuery={baseQueryString(params)}
        />
      </div>
    </>
  );
}
