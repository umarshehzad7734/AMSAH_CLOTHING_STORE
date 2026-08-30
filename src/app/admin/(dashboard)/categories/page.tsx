import type { Metadata } from "next";
import { requireAdmin } from "@/lib/auth";
import { getAllCategories } from "@/server/categories";
import { AdminPageHeader } from "@/components/admin/admin-ui";
import { CategoryManager } from "@/components/admin/category-manager";

export const metadata: Metadata = { title: "Categories" };
export const dynamic = "force-dynamic";

export default async function AdminCategoriesPage() {
  await requireAdmin();
  const categories = await getAllCategories();

  return (
    <>
      <AdminPageHeader
        title="Categories"
        description="Top-level collections and their subcategories. These drive the store navigation."
      />
      <CategoryManager categories={categories} />
    </>
  );
}
