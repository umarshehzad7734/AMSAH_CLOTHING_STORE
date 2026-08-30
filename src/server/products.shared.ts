/**
 * Catalogue constants shared by Server and Client Components. Kept separate
 * from `products.ts` so importing them does not pull Prisma into the browser
 * bundle.
 */

export const SORT_OPTIONS = [
  { value: "newest", label: "Newest" },
  { value: "price-asc", label: "Price: Low to High" },
  { value: "price-desc", label: "Price: High to Low" },
  { value: "popular", label: "Most Popular" },
  { value: "featured", label: "Featured" },
] as const;

export type SortValue = (typeof SORT_OPTIONS)[number]["value"];

export function isSortValue(value: string | undefined): value is SortValue {
  return !!value && SORT_OPTIONS.some((option) => option.value === value);
}
