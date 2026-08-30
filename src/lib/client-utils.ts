/**
 * Re-exports of the helpers Client Components use most, so they can pull them
 * from one place. Everything here is safe to run in the browser.
 */
export {
  cn,
  formatPrice,
  formatDate,
  formatDateTime,
  discountPercent,
  effectivePrice,
  truncate,
  buildQuery,
} from "@/lib/utils";
export { isPlaceholder } from "@/config/site";
