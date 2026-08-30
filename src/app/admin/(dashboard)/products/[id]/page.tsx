import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { ExternalLink } from "lucide-react";
import { requireAdmin } from "@/lib/auth";
import { getAdminProduct } from "@/server/admin";
import { getAllCategories } from "@/server/categories";
import { AdminPageHeader } from "@/components/admin/admin-ui";
import { ProductForm } from "@/components/admin/product-form";

export const metadata: Metadata = { title: "Edit Product" };
export const dynamic = "force-dynamic";

export default async function EditProductPage({
  params,
  searchParams,
}: {
  params: Promise<{ id: string }>;
  searchParams: Promise<{ saved?: string }>;
}) {
  await requireAdmin();
  const [{ id }, { saved }] = await Promise.all([params, searchParams]);

  const [product, categories] = await Promise.all([getAdminProduct(id), getAllCategories()]);
  if (!product) notFound();

  return (
    <>
      <Link
        href="/admin/products"
        className="mb-4 inline-block text-[12px] uppercase tracking-[0.1em] text-charcoal underline-offset-2 hover:text-espresso hover:underline"
      >
        ← Back to products
      </Link>

      <AdminPageHeader
        title={product.name}
        description={`SKU ${product.sku}`}
        action={
          product.status === "ACTIVE" ? (
            <a
              href={`/products/${product.slug}`}
              target="_blank"
              rel="noreferrer"
              className="inline-flex items-center gap-1.5 text-[12px] uppercase tracking-[0.1em] text-espresso underline underline-offset-2"
            >
              View in store
              <ExternalLink aria-hidden className="h-3.5 w-3.5" />
            </a>
          ) : undefined
        }
      />

      <ProductForm
        saved={saved === "1"}
        categories={categories.map((c) => ({ id: c.id, name: c.name, parentId: c.parentId }))}
        product={{
          id: product.id,
          name: product.name,
          slug: product.slug,
          sku: product.sku,
          description: product.description,
          details: product.details ?? "",
          price: product.price,
          salePrice: product.salePrice,
          categoryId: product.categoryId,
          subcategoryId: product.subcategoryId ?? "",
          status: product.status,
          isFeatured: product.isFeatured,
          isNewArrival: product.isNewArrival,
          isBestSeller: product.isBestSeller,
          tags: product.tags,
          images: product.images.map((image) => ({ url: image.url, alt: image.alt })),
          variants: product.variants.map((variant) => ({
            id: variant.id,
            size: variant.size,
            color: variant.color,
            colorHex: variant.colorHex,
            stock: variant.stock,
            priceDiff: variant.priceDiff,
          })),
        }}
      />
    </>
  );
}
