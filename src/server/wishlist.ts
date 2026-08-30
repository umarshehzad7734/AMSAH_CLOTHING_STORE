import "server-only";
import { prisma } from "@/lib/prisma";
import { getCurrentUser } from "@/lib/auth";

/**
 * Wishlists are only persisted for signed-in customers. Guests get a local,
 * per-browser wishlist held in localStorage (see WishlistProvider), which is
 * merged into their account the first time they sign in.
 */
export async function getWishlist() {
  const user = await getCurrentUser();
  if (!user) return [];

  const items = await prisma.wishlistItem.findMany({
    where: { userId: user.id },
    orderBy: { createdAt: "desc" },
    include: {
      product: {
        select: {
          id: true,
          name: true,
          slug: true,
          price: true,
          salePrice: true,
          status: true,
          isNewArrival: true,
          isBestSeller: true,
          category: { select: { name: true } },
          images: { select: { url: true, alt: true }, orderBy: { position: "asc" }, take: 2 },
          variants: { select: { stock: true } },
        },
      },
    },
  });

  return items
    .filter((item) => item.product.status === "ACTIVE")
    .map((item) => ({
      id: item.product.id,
      name: item.product.name,
      slug: item.product.slug,
      price: item.product.price,
      salePrice: item.product.salePrice,
      isNewArrival: item.product.isNewArrival,
      isBestSeller: item.product.isBestSeller,
      categoryName: item.product.category.name,
      images: item.product.images,
      totalStock: item.product.variants.reduce((sum, v) => sum + v.stock, 0),
    }));
}

/** Product ids on the signed-in customer's wishlist, for heart-icon state. */
export async function getWishlistProductIds(): Promise<string[]> {
  const user = await getCurrentUser();
  if (!user) return [];
  const items = await prisma.wishlistItem.findMany({
    where: { userId: user.id },
    select: { productId: true },
  });
  return items.map((i) => i.productId);
}
