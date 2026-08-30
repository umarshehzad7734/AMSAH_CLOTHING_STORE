import { isSortValue } from "@/server/products.shared";
import type { ProductQuery } from "@/server/products";

/** Next.js hands search params through as this shape. */
export type SearchParams = Record<string, string | string[] | undefined>;

const asArray = (value: string | string[] | undefined): string[] =>
  value === undefined ? [] : Array.isArray(value) ? value : [value];

const asNumber = (value: string | string[] | undefined): number | undefined => {
  const raw = Array.isArray(value) ? value[0] : value;
  if (!raw) return undefined;
  const parsed = Number(raw);
  return Number.isFinite(parsed) && parsed >= 0 ? Math.trunc(parsed) : undefined;
};

const asString = (value: string | string[] | undefined): string | undefined => {
  const raw = Array.isArray(value) ? value[0] : value;
  return raw?.trim() || undefined;
};

/**
 * Turns raw URL search params into a validated ProductQuery. Anything
 * unrecognised is dropped rather than passed to the database.
 */
export function parseCatalogParams(
  params: SearchParams,
  defaults: Partial<ProductQuery> = {},
): ProductQuery {
  const sortParam = asString(params.sort);

  return {
    ...defaults,
    subcategory: asString(params.subcategory) ?? defaults.subcategory,
    search: asString(params.q) ?? defaults.search,
    sizes: asArray(params.size).filter(Boolean).slice(0, 20),
    colors: asArray(params.color).filter(Boolean).slice(0, 20),
    minPrice: asNumber(params.minPrice),
    maxPrice: asNumber(params.maxPrice),
    inStock: asString(params.inStock) === "1",
    onSale: asString(params.onSale) === "1" || defaults.onSale,
    sort: isSortValue(sortParam) ? sortParam : "newest",
    page: Math.max(1, asNumber(params.page) ?? 1),
    perPage: defaults.perPage ?? 12,
  };
}

/** The current query string with `page` removed, for pagination links. */
export function baseQueryString(params: SearchParams): string {
  const search = new URLSearchParams();
  for (const [key, value] of Object.entries(params)) {
    if (key === "page" || value === undefined) continue;
    for (const item of asArray(value)) if (item) search.append(key, item);
  }
  return search.toString();
}
