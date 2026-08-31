"use client";

import * as React from "react";
import { useRouter } from "next/navigation";
import { Check, Heart, ShoppingBag, TriangleAlert } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Price } from "@/components/ui/price";
import { Badge } from "@/components/ui/badge";
import { QuantityStepper } from "@/components/ui/quantity-stepper";
import { Alert } from "@/components/ui/alert";
import { useCart } from "@/components/providers/cart-provider";
import { useWishlist } from "@/components/providers/wishlist-provider";
import { commerceConfig } from "@/config/site";
import { cn, discountPercent } from "@/lib/client-utils";

export type PurchaseVariant = {
  id: string;
  size: string;
  color: string;
  colorHex: string;
  stock: number;
  priceDiff: number;
};

/** Below this, the page nudges the customer that stock is running out. */
const LOW_STOCK_THRESHOLD = 5;

/**
 * Size / colour / quantity selection plus add to cart and buy now.
 *
 * Stock and price shown here are only a preview — the server re-checks both
 * when the item is added, so nothing can be bought that is not available.
 */
export function ProductPurchase({
  productId,
  productName,
  price,
  salePrice,
  variants,
  compact = false,
  onAdded,
}: {
  productId: string;
  productName: string;
  price: number;
  salePrice: number | null;
  variants: PurchaseVariant[];
  /** Tightens spacing and trims extras, for the quick view modal. */
  compact?: boolean;
  /** Called after a successful add — used to close the quick view. */
  onAdded?: () => void;
}) {
  const { addItem, pending, openDrawer } = useCart();
  const { has, toggle } = useWishlist();
  const router = useRouter();

  const colors = React.useMemo(() => {
    const map = new Map<string, string>();
    for (const variant of variants) if (!map.has(variant.color)) map.set(variant.color, variant.colorHex);
    return [...map.entries()].map(([name, hex]) => ({ name, hex }));
  }, [variants]);

  const sizes = React.useMemo(
    () => [...new Set(variants.map((v) => v.size))],
    [variants],
  );

  // Preselect the first colour that has any stock at all.
  const [color, setColor] = React.useState<string>(() => {
    const inStock = colors.find((c) => variants.some((v) => v.color === c.name && v.stock > 0));
    return (inStock ?? colors[0])?.name ?? "";
  });
  const [size, setSize] = React.useState<string>("");
  const [quantity, setQuantity] = React.useState(1);
  const [error, setError] = React.useState<string | null>(null);

  const selected = variants.find((v) => v.color === color && v.size === size) ?? null;
  const maxQuantity = Math.max(
    1,
    Math.min(selected?.stock ?? commerceConfig.maxQuantityPerItem, commerceConfig.maxQuantityPerItem),
  );

  // Changing the selection re-derives the quantity cap and clears any earlier
  // validation message. Both are adjusted during render rather than in an
  // effect, so the panel never paints an out-of-range quantity first.
  const selectionKey = `${color}|${size}`;
  const [lastSelection, setLastSelection] = React.useState(selectionKey);
  if (lastSelection !== selectionKey) {
    setLastSelection(selectionKey);
    setError(null);
    if (quantity > maxQuantity) setQuantity(maxQuantity);
  }

  const stockForSize = (candidate: string) =>
    variants.find((v) => v.color === color && v.size === candidate)?.stock ?? 0;
  const stockForColor = (candidate: string) =>
    variants.filter((v) => v.color === candidate).reduce((sum, v) => sum + v.stock, 0);

  const totalStock = variants.reduce((sum, v) => sum + v.stock, 0);
  const soldOut = totalStock === 0;
  const unitPrice = (salePrice && salePrice < price ? salePrice : price) + (selected?.priceDiff ?? 0);
  const saved = discountPercent(price, salePrice);
  const saveable = has(productId);

  const validate = () => {
    if (soldOut) {
      setError("This product is out of stock.");
      return false;
    }
    if (colors.length > 0 && !color) {
      setError("Please choose a colour.");
      return false;
    }
    if (!size) {
      setError("Please choose a size.");
      return false;
    }
    if (!selected) {
      setError("That size and colour combination is not available.");
      return false;
    }
    if (selected.stock <= 0) {
      setError("That size and colour is sold out. Try another option.");
      return false;
    }
    setError(null);
    return true;
  };

  const handleAdd = async () => {
    if (!validate() || !selected) return false;
    const added = await addItem(selected.id, quantity);
    // Close the quick view so the cart drawer is not stacked behind it.
    if (added) onAdded?.();
    return added;
  };

  const handleBuyNow = async () => {
    const added = await handleAdd();
    if (added) router.push("/checkout");
  };

  return (
    <div className={cn(compact ? "space-y-4" : "space-y-6")}>
      <div>
        <Price price={price + (selected?.priceDiff ?? 0)} salePrice={salePrice ? unitPrice : null} size="lg" />
        {saved > 0 && (
          <p className="mt-1.5 text-[13px] text-rose">
            You save {saved}% on this piece
          </p>
        )}
        {!compact && (
          <p className="mt-1 text-[12px] text-charcoal-light">Inclusive of all taxes</p>
        )}
      </div>

      {/* Stock status */}
      <div>
        {soldOut ? (
          <Badge tone="danger">Out of stock</Badge>
        ) : selected ? (
          selected.stock <= 0 ? (
            <Badge tone="danger">Sold out in this size</Badge>
          ) : selected.stock <= LOW_STOCK_THRESHOLD ? (
            <Badge tone="warning">Only {selected.stock} left</Badge>
          ) : (
            <Badge tone="success">In stock</Badge>
          )
        ) : (
          <Badge tone="neutral">Select a size to check availability</Badge>
        )}
      </div>

      {/* Colour */}
      {colors.length > 0 && (
        <fieldset>
          <legend className="mb-2.5 text-[12px] font-medium uppercase tracking-[0.1em] text-charcoal">
            Colour: <span className="text-espresso">{color}</span>
          </legend>
          <div className="flex flex-wrap gap-2.5">
            {colors.map((option) => {
              const active = option.name === color;
              const unavailable = stockForColor(option.name) === 0;
              return (
                <button
                  key={option.name}
                  type="button"
                  onClick={() => setColor(option.name)}
                  aria-pressed={active}
                  aria-label={`${option.name}${unavailable ? " (sold out)" : ""}`}
                  title={option.name}
                  className={cn(
                    "relative h-9 w-9 rounded-full border transition-all",
                    active
                      ? "border-espresso ring-1 ring-espresso ring-offset-2"
                      : "border-taupe hover:border-charcoal",
                    unavailable && "opacity-45",
                  )}
                  style={{ backgroundColor: option.hex }}
                >
                  {unavailable && (
                    <span aria-hidden className="absolute inset-0 flex items-center justify-center">
                      <span className="h-px w-7 rotate-45 bg-espresso/70" />
                    </span>
                  )}
                  {active && !unavailable && (
                    <Check
                      aria-hidden
                      className="absolute inset-0 m-auto h-3.5 w-3.5 text-white mix-blend-difference"
                    />
                  )}
                </button>
              );
            })}
          </div>
        </fieldset>
      )}

      {/* Size */}
      <fieldset>
        <legend className="mb-2.5 flex w-full items-center justify-between text-[12px] font-medium uppercase tracking-[0.1em] text-charcoal">
          <span>Size{size && <span className="ml-1 text-espresso">{size}</span>}</span>
          <a href="/size-guide" className="normal-case tracking-normal text-espresso underline underline-offset-2">
            Size guide
          </a>
        </legend>
        <div className="flex flex-wrap gap-2">
          {sizes.map((option) => {
            const stock = stockForSize(option);
            const active = option === size;
            const unavailable = stock <= 0;
            return (
              <button
                key={option}
                type="button"
                onClick={() => setSize(option)}
                disabled={unavailable}
                aria-pressed={active}
                aria-label={`Size ${option}${unavailable ? " (sold out)" : ""}`}
                className={cn(
                  "relative min-w-14 border px-3 py-2.5 text-[13px] transition-colors",
                  active
                    ? "border-espresso bg-espresso text-ivory"
                    : "border-taupe text-espresso hover:border-espresso",
                  unavailable &&
                    "cursor-not-allowed border-taupe/60 text-charcoal-light line-through hover:border-taupe/60",
                )}
              >
                {option}
              </button>
            );
          })}
        </div>
      </fieldset>

      {/* Quantity */}
      <div>
        <p className="mb-2.5 text-[12px] font-medium uppercase tracking-[0.1em] text-charcoal">Quantity</p>
        <QuantityStepper
          value={quantity}
          onChange={setQuantity}
          max={maxQuantity}
          disabled={soldOut || !selected}
        />
        {!compact && selected && selected.stock > 0 && selected.stock < commerceConfig.maxQuantityPerItem && (
          <p className="mt-2 text-[12px] text-charcoal-light">
            Maximum {selected.stock} available in this size and colour.
          </p>
        )}
      </div>

      {error && (
        <Alert tone="warning">
          <span className="flex items-center gap-1.5">
            <TriangleAlert aria-hidden className="h-3.5 w-3.5" />
            {error}
          </span>
        </Alert>
      )}

      {/* Actions */}
      <div className="space-y-2.5 pt-1">
        <div className="flex gap-2.5">
          <Button
            size="lg"
            fullWidth
            loading={pending}
            disabled={soldOut}
            onClick={() => void handleAdd()}
          >
            <ShoppingBag aria-hidden className="h-4 w-4" />
            {soldOut ? "Out of stock" : "Add to bag"}
          </Button>
          <Button
            size="icon"
            variant="outline"
            aria-pressed={saveable}
            aria-label={saveable ? "Remove from wishlist" : "Save to wishlist"}
            onClick={() => void toggle(productId, productName)}
            className="h-13 w-13 shrink-0"
          >
            <Heart aria-hidden className={cn("h-4.5 w-4.5", saveable && "fill-rose text-rose")} />
          </Button>
        </div>

        <Button
          size="lg"
          variant="outline"
          fullWidth
          disabled={soldOut || pending}
          onClick={() => void handleBuyNow()}
        >
          Buy it now
        </Button>

        {!compact && !soldOut && (
          <button
            type="button"
            onClick={openDrawer}
            className="min-h-8 w-full pt-1 text-center text-[12px] text-charcoal underline underline-offset-2 hover:text-espresso"
          >
            View your bag
          </button>
        )}
      </div>
    </div>
  );
}
