"use client";

import Image from "next/image";
import Link from "next/link";
import { ShoppingBag, Trash2, TriangleAlert } from "lucide-react";
import { QuantityStepper } from "@/components/ui/quantity-stepper";
import { EmptyState } from "@/components/ui/empty-state";
import { ButtonLink } from "@/components/ui/button";
import { Alert } from "@/components/ui/alert";
import { useCart } from "@/components/providers/cart-provider";
import { commerceConfig } from "@/config/site";
import { formatPrice } from "@/lib/client-utils";

export function CartTable() {
  const { cart, updateItem, removeItem, pending } = useCart();

  if (cart.lines.length === 0) {
    return (
      <EmptyState
        icon={ShoppingBag}
        title="Your bag is empty"
        description="Browse the collection and add something you like — it will appear here."
        action={<ButtonLink href="/shop">Start shopping</ButtonLink>}
      />
    );
  }

  return (
    <div className="grid gap-10 lg:grid-cols-[1fr_360px] lg:gap-14">
      <div>
        {cart.hasStockIssues && (
          <Alert tone="warning" title="Some items need attention" className="mb-6">
            One or more items are no longer available in the quantity you chose. Adjust them before
            checking out.
          </Alert>
        )}

        <ul className="divide-y divide-taupe border-y border-taupe">
          {cart.lines.map((line) => (
            <li key={line.itemId} className="flex gap-4 py-5 sm:gap-6">
              <Link
                href={`/products/${line.slug}`}
                className="relative h-36 w-26 shrink-0 overflow-hidden bg-ivory-deep sm:h-44 sm:w-32"
              >
                <Image
                  src={line.image}
                  alt={line.imageAlt}
                  fill
                  sizes="(max-width: 640px) 104px, 128px"
                  className="object-cover"
                />
              </Link>

              <div className="flex min-w-0 flex-1 flex-col">
                <div className="flex items-start justify-between gap-3">
                  <div className="min-w-0">
                    <Link
                      href={`/products/${line.slug}`}
                      className="text-[15px] leading-snug text-espresso hover:text-charcoal"
                    >
                      {line.name}
                    </Link>
                    <p className="mt-1.5 text-[13px] text-charcoal">
                      {line.size} · {line.color}
                    </p>
                    <p className="mt-0.5 text-[12px] text-charcoal-light">SKU: {line.sku}</p>
                  </div>
                  <button
                    type="button"
                    onClick={() => void removeItem(line.itemId)}
                    aria-label={`Remove ${line.name} from bag`}
                    className="shrink-0 p-1.5 text-charcoal-light transition-colors hover:text-danger"
                  >
                    <Trash2 aria-hidden className="h-4 w-4" />
                  </button>
                </div>

                {line.exceedsStock && (
                  <p className="mt-2 flex items-center gap-1.5 text-[12px] text-danger">
                    <TriangleAlert aria-hidden className="h-3.5 w-3.5" />
                    Only {line.stock} left — reduce the quantity to continue.
                  </p>
                )}

                <div className="mt-auto flex flex-wrap items-end justify-between gap-3 pt-3">
                  <QuantityStepper
                    value={line.quantity}
                    min={1}
                    max={Math.max(1, Math.min(line.stock, commerceConfig.maxQuantityPerItem))}
                    disabled={pending}
                    onChange={(next) => void updateItem(line.itemId, next)}
                    label={`Quantity for ${line.name}`}
                  />
                  <div className="text-right">
                    <p className="text-[15px] font-medium text-espresso">
                      {formatPrice(line.lineTotal)}
                    </p>
                    {line.quantity > 1 && (
                      <p className="text-[12px] text-charcoal-light">
                        {formatPrice(line.unitPrice)} each
                      </p>
                    )}
                  </div>
                </div>
              </div>
            </li>
          ))}
        </ul>

        <div className="mt-6">
          <ButtonLink href="/shop" variant="ghost" size="sm">
            ← Continue shopping
          </ButtonLink>
        </div>
      </div>

      <CartSummaryPanel />
    </div>
  );
}

function CartSummaryPanel() {
  const { cart } = useCart();

  return (
    <aside aria-label="Order summary" className="lg:sticky lg:top-24 lg:self-start">
      <div className="border border-taupe bg-white p-5 sm:p-6">
        <h2 className="text-[13px] font-medium uppercase tracking-[0.14em] text-espresso">
          Order summary
        </h2>

        <dl className="mt-5 space-y-2.5 text-[14px]">
          <div className="flex justify-between">
            <dt className="text-charcoal">
              Subtotal ({cart.itemCount} item{cart.itemCount === 1 ? "" : "s"})
            </dt>
            <dd className="text-espresso">{formatPrice(cart.subtotal)}</dd>
          </div>
          <div className="flex justify-between">
            <dt className="text-charcoal">Delivery</dt>
            <dd className="text-espresso">
              {cart.shipping === 0 ? "Free" : formatPrice(cart.shipping)}
            </dd>
          </div>
          <div className="flex justify-between border-t border-taupe pt-3 text-[17px]">
            <dt className="font-medium text-espresso">Total</dt>
            <dd className="font-medium text-espresso">{formatPrice(cart.total)}</dd>
          </div>
        </dl>

        {cart.freeShippingRemaining > 0 && (
          <p className="mt-3 text-[12px] text-charcoal">
            Add {formatPrice(cart.freeShippingRemaining)} more for free delivery.
          </p>
        )}

        <p className="mt-3 text-[12px] text-charcoal-light">
          Have a discount code? Enter it at checkout.
        </p>

        <ButtonLink
          href="/checkout"
          size="lg"
          fullWidth
          className="mt-5"
          aria-disabled={cart.hasStockIssues}
        >
          Proceed to checkout
        </ButtonLink>
      </div>
    </aside>
  );
}
