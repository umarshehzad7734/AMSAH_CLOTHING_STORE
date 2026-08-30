import type { Metadata } from "next";
import Link from "next/link";
import { requireAdmin } from "@/lib/auth";
import { getAllCategories } from "@/server/categories";
import { AdminPageHeader } from "@/components/admin/admin-ui";
import { ProductForm } from "@/components/admin/product-form";

export const metadata: Metadata = { title: "Add Product" };
export const dynamic = "force-dynamic";

export default async function NewProductPage() {
  await requireAdmin();
  const categories = await getAllCategories();

  return (
    <>
      <Link
        href="/admin/products"
        className="mb-4 inline-block text-[12px] uppercase tracking-[0.1em] text-charcoal underline-offset-2 hover:text-espresso hover:underline"
      >
        ← Back to products
      </Link>
      <AdminPageHeader
        title="Add product"
        description="Create a new product. Save it as a draft first if you are not ready to publish."
      />
      <ProductForm
        categories={categories.map((c) => ({ id: c.id, name: c.name, parentId: c.parentId }))}
      />
    </>
  );
}
