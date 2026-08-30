import { cn, discountPercent, formatPrice } from "@/lib/utils";

/** Consistent price presentation: sale price first, original struck through. */
export function Price({
  price,
  salePrice,
  size = "md",
  className,
  showDiscount = false,
}: {
  price: number;
  salePrice?: number | null;
  size?: "sm" | "md" | "lg";
  className?: string;
  showDiscount?: boolean;
}) {
  const onSale = !!salePrice && salePrice > 0 && salePrice < price;
  const percent = discountPercent(price, salePrice);
  const sizes = {
    sm: { main: "text-[13px]", old: "text-[12px]" },
    md: { main: "text-[15px]", old: "text-[13px]" },
    lg: { main: "text-[22px]", old: "text-[15px]" },
  }[size];

  return (
    <span className={cn("inline-flex flex-wrap items-baseline gap-2", className)}>
      <span className={cn("font-medium text-espresso", sizes.main)}>
        {formatPrice(onSale ? salePrice! : price)}
      </span>
      {onSale && (
        <>
          <span className={cn("text-charcoal-light line-through", sizes.old)}>
            {formatPrice(price)}
          </span>
          {showDiscount && (
            <span className={cn("font-medium text-rose", sizes.old)}>{percent}% off</span>
          )}
        </>
      )}
    </span>
  );
}
