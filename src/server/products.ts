import "server-only";
import { Prisma, prisma } from "@/lib/prisma";
import { effectivePrice } from "@/lib/utils";

/** Fields every product card needs — kept narrow so lists stay fast. */
const cardSelect = {
  id: true,
  name: true,
  slug: true,
  sku: true,
  price: true,
  salePrice: true,
  isNewArrival: true,
  isBestSeller: true,
  isFeatured: true,
  createdAt: true,
  category: { select: { name: true, slug: true } },
  images: { select: { url: true, alt: true }, orderBy: { position: "asc" }, take: 2 },
  variants: { select: { stock: true } },
} satisfies Prisma.ProductSelect;

type ProductCardRow = Prisma.ProductGetPayload<{ select: typeof cardSelect }>;

export type ProductCardData = {
  id: string;
  name: string;
  slug: string;
  price: number;
  salePrice: number | null;
  isNewArrival: boolean;
  isBestSeller: boolean;
  categoryName: string;
  images: { url: string; alt: string }[];
  /** Total stock across every variant — drives the "Sold out" state. */
  totalStock: number;
};

function toCard(row: ProductCardRow): ProductCardData {
  return {
    id: row.id,
    name: row.name,
    slug: row.slug,
    price: row.price,
    salePrice: row.salePrice,
    isNewArrival: row.isNewArrival,
    isBestSeller: row.isBestSeller,
    categoryName: row.category.name,
    images: row.images.length
      ? row.images
      : [{ url: "/banners/og-default.svg", alt: `${row.name} — image coming soon` }],
    totalStock: row.variants.reduce((sum, v) => sum + v.stock, 0),
  };
}

// ---------------------------------------------------------------------------
// Homepage / merchandising queries
// ---------------------------------------------------------------------------

export async function getFeaturedProducts(limit = 8): Promise<ProductCardData[]> {
  const rows = await prisma.product.findMany({
    where: { status: "ACTIVE", isFeatured: true },
    select: cardSelect,
    orderBy: { createdAt: "desc" },
    take: limit,
  });
  return rows.map(toCard);
}

export async function getNewArrivals(limit = 8): Promise<ProductCardData[]> {
  const rows = await prisma.product.findMany({
    where: { status: "ACTIVE", isNewArrival: true },
    select: cardSelect,
    orderBy: { createdAt: "desc" },
    take: limit,
  });
  return rows.map(toCard);
}

export async function getBestSellers(limit = 8): Promise<ProductCardData[]> {
  const rows = await prisma.product.findMany({
    where: { status: "ACTIVE", isBestSeller: true },
    select: cardSelect,
    orderBy: { soldCount: "desc" },
    take: limit,
  });
  return rows.map(toCard);
}

export async function getSaleProducts(limit = 8): Promise<ProductCardData[]> {
  const rows = await prisma.product.findMany({
    where: { status: "ACTIVE", salePrice: { not: null } },
    select: cardSelect,
    orderBy: { createdAt: "desc" },
    take: limit,
  });
  return rows.map(toCard);
}

export async function getProductsByCategorySlug(slug: string, limit = 8): Promise<ProductCardData[]> {
  const rows = await prisma.product.findMany({
    where: { status: "ACTIVE", category: { slug } },
    select: cardSelect,
    orderBy: { createdAt: "desc" },
    take: limit,
  });
  return rows.map(toCard);
}

// ---------------------------------------------------------------------------
// Product detail
// ---------------------------------------------------------------------------

export async function getProductBySlug(slug: string) {
  return prisma.product.findFirst({
    where: { slug, status: "ACTIVE" },
    include: {
      category: { select: { id: true, name: true, slug: true } },
      subcategory: { select: { id: true, name: true, slug: true } },
      images: { orderBy: { position: "asc" } },
      variants: { orderBy: [{ color: "asc" }, { size: "asc" }] },
    },
  });
}

export type ProductDetail = NonNullable<Awaited<ReturnType<typeof getProductBySlug>>>;

/** Products from the same category, excluding the one being viewed. */
export async function getRelatedProducts(
  productId: string,
  categoryId: string,
  limit = 4,
): Promise<ProductCardData[]> {
  const rows = await prisma.product.findMany({
    where: { status: "ACTIVE", categoryId, id: { not: productId } },
    select: cardSelect,
    orderBy: { soldCount: "desc" },
    take: limit,
  });
  return rows.map(toCard);
}

export async function getAllProductSlugs() {
  return prisma.product.findMany({
    where: { status: "ACTIVE" },
    select: { slug: true, updatedAt: true },
  });
}

// ---------------------------------------------------------------------------
// Listing: search, filter, sort, paginate
// ---------------------------------------------------------------------------

export { SORT_OPTIONS, isSortValue, type SortValue } from "@/server/products.shared";
import type { SortValue } from "@/server/products.shared";

export type ProductQuery = {
  /** Top-level category slug, e.g. "women". */
  category?: string;
  /** Subcategory short slug, e.g. "unstitched". */
  subcategory?: string;
  search?: string;
  sizes?: string[];
  colors?: string[];
  minPrice?: number;
  maxPrice?: number;
  /** Only products with at least one variant in stock. */
  inStock?: boolean;
  /** Only products with a sale price. */
  onSale?: boolean;
  /** Virtual collections that are not real categories. */
  collection?: "new-arrivals" | "sale" | "best-sellers" | "featured";
  sort?: SortValue;
  page?: number;
  perPage?: number;
};

function buildWhere(query: ProductQuery): Prisma.ProductWhereInput {
  const and: Prisma.ProductWhereInput[] = [{ status: "ACTIVE" }];

  if (query.category) and.push({ category: { slug: query.category } });
  if (query.subcategory) {
    // Subcategory slugs are stored namespaced ("women-unstitched") but the URL
    // carries the short form, so match on the suffix.
    and.push({
      subcategory: {
        OR: [{ slug: query.subcategory }, { slug: { endsWith: `-${query.subcategory}` } }],
      },
    });
  }

  if (query.collection === "new-arrivals") and.push({ isNewArrival: true });
  if (query.collection === "best-sellers") and.push({ isBestSeller: true });
  if (query.collection === "featured") and.push({ isFeatured: true });
  if (query.collection === "sale" || query.onSale) and.push({ salePrice: { not: null } });

  if (query.search?.trim()) {
    const term = query.search.trim();
    and.push({
      OR: [
        { name: { contains: term, mode: "insensitive" } },
        { description: { contains: term, mode: "insensitive" } },
        { sku: { contains: term, mode: "insensitive" } },
        { tags: { hasSome: term.toLowerCase().split(/\s+/).filter(Boolean) } },
        { category: { name: { contains: term, mode: "insensitive" } } },
        { subcategory: { name: { contains: term, mode: "insensitive" } } },
        { variants: { some: { color: { contains: term, mode: "insensitive" } } } },
      ],
    });
  }

  if (query.sizes?.length) and.push({ variants: { some: { size: { in: query.sizes } } } });
  if (query.colors?.length) and.push({ variants: { some: { color: { in: query.colors } } } });
  if (query.inStock) and.push({ variants: { some: { stock: { gt: 0 } } } });

  // Price filters compare against the price the customer actually pays.
  if (query.minPrice !== undefined) {
    and.push({
      OR: [
        { salePrice: { not: null, gte: query.minPrice } },
        { salePrice: null, price: { gte: query.minPrice } },
      ],
    });
  }
  if (query.maxPrice !== undefined) {
    and.push({
      OR: [
        { salePrice: { not: null, lte: query.maxPrice } },
        { salePrice: null, price: { lte: query.maxPrice } },
      ],
    });
  }

  return { AND: and };
}

function buildOrderBy(sort: SortValue = "newest"): Prisma.ProductOrderByWithRelationInput[] {
  switch (sort) {
    case "price-asc":
      return [{ price: "asc" }, { name: "asc" }];
    case "price-desc":
      return [{ price: "desc" }, { name: "asc" }];
    case "popular":
      return [{ soldCount: "desc" }, { createdAt: "desc" }];
    case "featured":
      return [{ isFeatured: "desc" }, { soldCount: "desc" }];
    case "newest":
    default:
      return [{ createdAt: "desc" }];
  }
}

export type ProductListResult = {
  products: ProductCardData[];
  total: number;
  page: number;
  perPage: number;
  totalPages: number;
};

export async function listProducts(query: ProductQuery): Promise<ProductListResult> {
  const perPage = Math.min(Math.max(query.perPage ?? 12, 1), 48);
  const page = Math.max(query.page ?? 1, 1);
  const where = buildWhere(query);

  const [rows, total] = await Promise.all([
    prisma.product.findMany({
      where,
      select: cardSelect,
      orderBy: buildOrderBy(query.sort),
      skip: (page - 1) * perPage,
      take: perPage,
    }),
    prisma.product.count({ where }),
  ]);

  let products = rows.map(toCard);

  // Sale prices mean database ordering by `price` is not quite the order the
  // customer sees, so the page is re-sorted by effective price.
  if (query.sort === "price-asc" || query.sort === "price-desc") {
    const direction = query.sort === "price-asc" ? 1 : -1;
    products = [...products].sort(
      (a, b) =>
        direction *
        (effectivePrice(a.price, a.salePrice) - effectivePrice(b.price, b.salePrice)),
    );
  }

  return {
    products,
    total,
    page,
    perPage,
    totalPages: Math.max(1, Math.ceil(total / perPage)),
  };
}

/**
 * The filter options that are actually available for a given query, so the
 * sidebar never offers a size or colour that would return nothing.
 */
export async function getFilterOptions(query: Pick<ProductQuery, "category" | "subcategory" | "collection" | "search">) {
  const where = buildWhere(query);

  const [variants, priceRange] = await Promise.all([
    prisma.productVariant.findMany({
      where: { product: where },
      select: { size: true, color: true, colorHex: true },
      distinct: ["size", "color"],
    }),
    prisma.product.aggregate({
      where,
      _min: { price: true },
      _max: { price: true },
    }),
  ]);

  const sizeOrder = [
    "XS", "S", "M", "L", "XL", "XXL", "One Size",
    "0-3M", "3-6M", "6-12M", "12-18M", "18-24M",
    "2-3Y", "4-5Y", "6-7Y", "8-9Y", "10-11Y",
  ];

  const sizes = [...new Set(variants.map((v) => v.size))].sort((a, b) => {
    const ai = sizeOrder.indexOf(a);
    const bi = sizeOrder.indexOf(b);
    if (ai === -1 && bi === -1) return a.localeCompare(b);
    if (ai === -1) return 1;
    if (bi === -1) return -1;
    return ai - bi;
  });

  const colorMap = new Map<string, string>();
  for (const v of variants) if (!colorMap.has(v.color)) colorMap.set(v.color, v.colorHex);
  const colors = [...colorMap.entries()]
    .map(([name, hex]) => ({ name, hex }))
    .sort((a, b) => a.name.localeCompare(b.name));

  return {
    sizes,
    colors,
    minPrice: priceRange._min.price ?? 0,
    maxPrice: priceRange._max.price ?? 0,
  };
}

/** Lightweight suggestions for the header search dropdown. */
export async function searchSuggestions(term: string, limit = 6) {
  const trimmed = term.trim();
  if (trimmed.length < 2) return [];

  const rows = await prisma.product.findMany({
    where: {
      status: "ACTIVE",
      OR: [
        { name: { contains: trimmed, mode: "insensitive" } },
        { sku: { contains: trimmed, mode: "insensitive" } },
        { tags: { hasSome: trimmed.toLowerCase().split(/\s+/).filter(Boolean) } },
      ],
    },
    select: {
      name: true,
      slug: true,
      price: true,
      salePrice: true,
      images: { select: { url: true, alt: true }, orderBy: { position: "asc" }, take: 1 },
      category: { select: { name: true } },
    },
    take: limit,
  });

  return rows.map((r) => ({
    name: r.name,
    slug: r.slug,
    price: r.price,
    salePrice: r.salePrice,
    image: r.images[0]?.url ?? null,
    category: r.category.name,
  }));
}

/** Product cards for a specific set of ids, preserving the requested order. */
export async function getProductCardsByIds(ids: string[]): Promise<ProductCardData[]> {
  if (ids.length === 0) return [];

  const rows = await prisma.product.findMany({
    where: { id: { in: ids }, status: "ACTIVE" },
    select: cardSelect,
  });

  const byId = new Map(rows.map((row) => [row.id, toCard(row)]));
  return ids.map((id) => byId.get(id)).filter((card): card is ProductCardData => !!card);
}

export type QuickViewProduct = {
  id: string;
  name: string;
  slug: string;
  sku: string;
  description: string;
  price: number;
  salePrice: number | null;
  categoryName: string;
  images: { url: string; alt: string }[];
  variants: {
    id: string;
    size: string;
    color: string;
    colorHex: string;
    stock: number;
    priceDiff: number;
  }[];
};

/** Just enough of a product to power the quick view modal. */
export async function getQuickViewProduct(slug: string): Promise<QuickViewProduct | null> {
  const product = await prisma.product.findFirst({
    where: { slug, status: "ACTIVE" },
    select: {
      id: true,
      name: true,
      slug: true,
      sku: true,
      description: true,
      price: true,
      salePrice: true,
      category: { select: { name: true } },
      images: { select: { url: true, alt: true }, orderBy: { position: "asc" }, take: 4 },
      variants: {
        select: { id: true, size: true, color: true, colorHex: true, stock: true, priceDiff: true },
        orderBy: [{ color: "asc" }, { size: "asc" }],
      },
    },
  });

  if (!product) return null;

  return {
    id: product.id,
    name: product.name,
    slug: product.slug,
    sku: product.sku,
    description: product.description,
    price: product.price,
    salePrice: product.salePrice,
    categoryName: product.category.name,
    images: product.images,
    variants: product.variants,
  };
}
