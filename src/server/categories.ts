import "server-only";
import { prisma } from "@/lib/prisma";
import { unstable_cache } from "next/cache";

/** Top-level categories with their subcategories, for nav and collection pages. */
export const getCategoryTree = unstable_cache(
  async () =>
    prisma.category.findMany({
      where: { parentId: null, isActive: true },
      orderBy: { position: "asc" },
      select: {
        id: true,
        name: true,
        slug: true,
        description: true,
        imageUrl: true,
        children: {
          where: { isActive: true },
          orderBy: { position: "asc" },
          select: { id: true, name: true, slug: true, description: true },
        },
      },
    }),
  ["category-tree"],
  { revalidate: 300, tags: ["categories"] },
);

export async function getCategoryBySlug(slug: string) {
  return prisma.category.findUnique({
    where: { slug },
    select: {
      id: true,
      name: true,
      slug: true,
      description: true,
      imageUrl: true,
      parentId: true,
      children: {
        where: { isActive: true },
        orderBy: { position: "asc" },
        select: { id: true, name: true, slug: true },
      },
    },
  });
}

/** Every category, flat, for admin selects. */
export async function getAllCategories() {
  return prisma.category.findMany({
    orderBy: [{ parentId: { sort: "asc", nulls: "first" } }, { position: "asc" }],
    select: {
      id: true,
      name: true,
      slug: true,
      parentId: true,
      isActive: true,
      position: true,
      description: true,
      imageUrl: true,
      parent: { select: { name: true } },
      _count: { select: { products: true, subProducts: true } },
    },
  });
}
