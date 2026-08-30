"use client";

import Image from "next/image";
import Link from "next/link";
import { ShoppingBag, Trash2, TriangleAlert } from "lucide-react";
import { Modal } from "@/components/ui/modal";
import { Button, ButtonLink } from "@/components/ui/button";
import { QuantityStepper } from "@/components/ui/quantity-stepper";
import { EmptyState } from "@/components/ui/empty-state";
import { useCart } from "@/components/providers/cart-provider";
import { commerceConfig } from "@/config/site";
import { formatPrice } from "@/lib/utils";

export function CartDrawer() {
  const { cart, drawerOpen, closeDrawer, updateItem, removeItem, pending } = useCart();

  return (
    <Modal open={drawerOpen} onClose={closeDrawer} title={`Your bag (${cart.itemCount})`} side="right">
      {cart.lines.length === 0 ? (
        <EmptyState
          icon={ShoppingBag}
          title="Your bag is empty"
          description="Once you add something you like, it will show up here."
          action={
            <Button variant="primary" onClick={closeDrawer}>
              Continue shopping
            </Button>
          }
        />
      ) : (
        <div className="flex h-full flex-col">
          {cart.freeShippingRemaining > 0 && (
            <div className="border-b border-taupe bg-ivory px-5 py-3">
              <p className="text-[12px] text-charcoal">
                Spend {formatPrice(cart.freeShippingRemaining)} more for free delivery.
              </p>
              <div className="mt-2 h-1 w-full overflow-hidden rounded-full bg-taupe/60">
                <div
                  className="h-full bg-espresso transition-[width] duration-500"
                  style={{
                    width: `${Math.min(100, (cart.subtotal / commerceConfig.freeShippingThreshold) * 100)}%`,
                  }}
                />
              </div>
            </div>
          )}

          <ul className="flex-1 divide-y divide-taupe px-5">
            {cart.lines.map((line) => (
              <li key={line.itemId} className="flex gap-4 py-4">
                <Link
                  href={`/products/${line.slug}`}
                  onClick={closeDrawer}
                  className="relative h-28 w-20 shrink-0 overflow-hidden bg-ivory-deep"
                >
                  <Image src={line.image} alt={line.imageAlt} fill sizes="80px" className="object-cover" />
                </Link>

                <div className="flex min-w-0 flex-1 flex-col">
                  <div className="flex items-start justify-between gap-2">
                    <Link
                      href={`/products/${line.slug}`}
                      onClick={closeDrawer}
                      className="text-[13px] leading-snug text-espresso hover:text-charcoal"
                    >
                      {line.name}
                    </Link>
                    <button
                      type="button"
                      onClick={() => void removeItem(line.itemId)}
                      aria-label={`Remove ${line.name} from bag`}
                      className="shrink-0 p-1 text-charcoal-light transition-colors hover:text-danger"
                    >
                      <Trash2 aria-hidden className="h-3.5 w-3.5" />
                    </button>
                  </div>

                  <p className="mt-1 text-[12px] text-charcoal">
                    {line.size} · {line.color}
                  </p>

                  {line.exceedsStock && (
                    <p className="mt-1 flex items-center gap-1 text-[11px] text-danger">
                      <TriangleAlert aria-hidden className="h-3 w-3" />
                      Only {line.stock} left
                    </p>
                  )}

                  <div className="mt-auto flex items-center justify-between pt-2">
                    <QuantityStepper
                      size="sm"
                      value={line.quantity}
                      min={1}
                      max={Math.max(1, Math.min(line.stock, commerceConfig.maxQuantityPerItem))}
                      disabled={pending}
                      onChange={(next) => void updateItem(line.itemId, next)}
                      label={`Quantity for ${line.name}`}
                    />
                    <span className="text-[13px] font-medium text-espresso">
                      {formatPrice(line.lineTotal)}
                    </span>
                  </div>
                </div>
              </li>
            ))}
          </ul>

          <div className="shrink-0 border-t border-taupe bg-white px-5 py-4">
            <dl className="space-y-1.5 text-[13px]">
              <div className="flex justify-between">
                <dt className="text-charcoal">Subtotal</dt>
                <dd className="font-medium text-espresso">{formatPrice(cart.subtotal)}</dd>
              </div>
              <div className="flex justify-between">
                <dt className="text-charcoal">Delivery</dt>
                <dd className="text-espresso">
                  {cart.shipping === 0 ? "Free" : formatPrice(cart.shipping)}
                </dd>
              </div>
              <div className="flex justify-between border-t border-taupe pt-2 text-[15px]">
                <dt className="font-medium text-espresso">Total</dt>
                <dd className="font-medium text-espresso">{formatPrice(cart.total)}</dd>
              </div>
            </dl>
            <p className="mt-1.5 text-[11px] text-charcoal-light">
              Discounts are applied at checkout.
            </p>

            <div className="mt-4 space-y-2">
              <ButtonLink href="/checkout" onClick={closeDrawer} fullWidth size="lg">
                Checkout
              </ButtonLink>
              <ButtonLink href="/cart" onClick={closeDrawer} variant="outline" fullWidth>
                View bag
              </ButtonLink>
            </div>
          </div>
        </div>
      )}
    </Modal>
  );
}
