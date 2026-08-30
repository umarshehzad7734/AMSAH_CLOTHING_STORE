"use client";

import * as React from "react";
import { useActionState } from "react";
import Image from "next/image";
import Link from "next/link";
import { Check, Info, Loader2, Tag, X } from "lucide-react";
import { placeOrderAction } from "@/app/actions/checkout";
import { checkCouponAction } from "@/app/actions/coupon";
import { emptyFormState } from "@/lib/form-state";
import { Button } from "@/components/ui/button";
import { Checkbox, Field, Input, Select, Textarea } from "@/components/ui/input";
import { Alert } from "@/components/ui/alert";
import { useCart } from "@/components/providers/cart-provider";
import { PROVINCES } from "@/lib/validation";
import { commerceConfig } from "@/config/site";
import { cn, formatPrice } from "@/lib/client-utils";
import type { PaymentOption } from "@/lib/payments";
import type { AddressValues } from "@/components/account/address-form";

export function CheckoutForm({
  paymentOptions,
  savedAddresses,
  customer,
  bankDetails,
}: {
  paymentOptions: PaymentOption[];
  savedAddresses: AddressValues[];
  customer: { name: string; email: string; phone: string | null } | null;
  bankDetails: { bankName: string; accountTitle: string; accountNumber: string; iban: string | null } | null;
}) {
  const [state, action, pending] = useActionState(placeOrderAction, emptyFormState);
  const { cart } = useCart();

  const available = paymentOptions.filter((option) => option.available);
  const [paymentMethod, setPaymentMethod] = React.useState(available[0]?.method ?? "COD");

  const defaultAddress = savedAddresses.find((a) => a.isDefault) ?? savedAddresses[0];
  const [selectedAddressId, setSelectedAddressId] = React.useState<string>(
    defaultAddress?.id ?? "new",
  );
  const activeAddress =
    selectedAddressId === "new" ? undefined : savedAddresses.find((a) => a.id === selectedAddressId);

  // Coupon state. This is only a preview — the discount is recalculated on the
  // server when the order is actually placed.
  const [couponInput, setCouponInput] = React.useState("");
  const [appliedCoupon, setAppliedCoupon] = React.useState<{ code: string; discount: number } | null>(null);
  const [couponMessage, setCouponMessage] = React.useState<string | null>(null);
  const [couponPending, startCouponTransition] = React.useTransition();

  const applyCoupon = () => {
    startCouponTransition(async () => {
      const result = await checkCouponAction(couponInput);
      setCouponMessage(result.message);
      if (result.ok && result.code) {
        setAppliedCoupon({ code: result.code, discount: result.discount ?? 0 });
      } else {
        setAppliedCoupon(null);
      }
    });
  };

  const removeCoupon = () => {
    setAppliedCoupon(null);
    setCouponInput("");
    setCouponMessage(null);
  };

  const discount = appliedCoupon?.discount ?? 0;
  const afterDiscount = Math.max(0, cart.subtotal - discount);
  const shipping =
    afterDiscount <= 0 || afterDiscount >= commerceConfig.freeShippingThreshold
      ? 0
      : commerceConfig.shippingFlatRate;
  const total = afterDiscount + shipping;

  const field = (name: string, fallback?: string | null) => state.values?.[name] ?? fallback ?? "";

  if (cart.lines.length === 0) {
    return (
      <Alert tone="info" title="Your bag is empty">
        <Link href="/shop" className="underline underline-offset-2">
          Browse the collection
        </Link>{" "}
        and add something before checking out.
      </Alert>
    );
  }

  return (
    <form action={action} className="grid gap-10 lg:grid-cols-[1fr_380px] lg:gap-14" noValidate>
      <input type="hidden" name="couponCode" value={appliedCoupon?.code ?? ""} />

      <div className="space-y-9">
        {state.message && !state.ok && <Alert tone="danger">{state.message}</Alert>}
        {cart.hasStockIssues && (
          <Alert tone="warning" title="Check your bag">
            Something in your bag is no longer available in the quantity you chose.{" "}
            <Link href="/cart" className="underline underline-offset-2">
              Review your bag
            </Link>
            .
          </Alert>
        )}

        {/* --- Contact ------------------------------------------------- */}
        <section aria-labelledby="contact-heading">
          <h2 id="contact-heading" className="mb-4 text-[18px]">
            1. Contact details
          </h2>
          <div className="grid gap-4 sm:grid-cols-2">
            <Field id="customerName" label="Full name" required error={state.errors?.customerName}>
              <Input
                id="customerName"
                name="customerName"
                key={`name-${selectedAddressId}`}
                defaultValue={field("customerName", activeAddress?.fullName ?? customer?.name)}
                autoComplete="name"
                required
                invalid={!!state.errors?.customerName}
              />
            </Field>
            <Field id="customerPhone" label="Phone" required error={state.errors?.customerPhone}>
              <Input
                id="customerPhone"
                name="customerPhone"
                type="tel"
                key={`phone-${selectedAddressId}`}
                defaultValue={field("customerPhone", activeAddress?.phone ?? customer?.phone)}
                autoComplete="tel"
                placeholder="0300 1234567"
                required
                invalid={!!state.errors?.customerPhone}
              />
            </Field>
          </div>
          <Field
            id="customerEmail"
            label="Email"
            hint="Your order confirmation and tracking details go here."
            required
            error={state.errors?.customerEmail}
            className="mt-4"
          >
            <Input
              id="customerEmail"
              name="customerEmail"
              type="email"
              defaultValue={field("customerEmail", customer?.email)}
              autoComplete="email"
              required
              invalid={!!state.errors?.customerEmail}
            />
          </Field>
        </section>

        {/* --- Delivery ------------------------------------------------ */}
        <section aria-labelledby="delivery-heading">
          <h2 id="delivery-heading" className="mb-4 text-[18px]">
            2. Delivery address
          </h2>

          {savedAddresses.length > 0 && (
            <fieldset className="mb-5">
              <legend className="sr-only">Choose a saved address</legend>
              <div className="grid gap-2.5 sm:grid-cols-2">
                {savedAddresses.map((address) => (
                  <label
                    key={address.id}
                    className={cn(
                      "cursor-pointer border bg-white p-3.5 text-[13px] transition-colors",
                      selectedAddressId === address.id
                        ? "border-espresso"
                        : "border-taupe hover:border-charcoal",
                    )}
                  >
                    <input
                      type="radio"
                      name="savedAddress"
                      value={address.id}
                      checked={selectedAddressId === address.id}
                      onChange={() => setSelectedAddressId(address.id!)}
                      className="sr-only"
                    />
                    <span className="flex items-center gap-2 font-medium text-espresso">
                      {selectedAddressId === address.id && <Check aria-hidden className="h-3.5 w-3.5" />}
                      {address.label}
                    </span>
                    <span className="mt-1 block text-charcoal">
                      {address.line1}, {address.city}
                    </span>
                  </label>
                ))}
                <label
                  className={cn(
                    "cursor-pointer border bg-white p-3.5 text-[13px] transition-colors",
                    selectedAddressId === "new" ? "border-espresso" : "border-taupe hover:border-charcoal",
                  )}
                >
                  <input
                    type="radio"
                    name="savedAddress"
                    value="new"
                    checked={selectedAddressId === "new"}
                    onChange={() => setSelectedAddressId("new")}
                    className="sr-only"
                  />
                  <span className="flex items-center gap-2 font-medium text-espresso">
                    {selectedAddressId === "new" && <Check aria-hidden className="h-3.5 w-3.5" />}
                    Use a new address
                  </span>
                </label>
              </div>
            </fieldset>
          )}

          <Field id="line1" label="Address" required error={state.errors?.line1}>
            <Input
              id="line1"
              name="line1"
              key={`line1-${selectedAddressId}`}
              defaultValue={field("line1", activeAddress?.line1)}
              autoComplete="address-line1"
              placeholder="House / flat number, street"
              required
              invalid={!!state.errors?.line1}
            />
          </Field>

          <Field id="line2" label="Area (optional)" className="mt-4">
            <Input
              id="line2"
              name="line2"
              key={`line2-${selectedAddressId}`}
              defaultValue={field("line2", activeAddress?.line2)}
              autoComplete="address-line2"
              placeholder="Block, sector, landmark"
            />
          </Field>

          <div className="mt-4 grid gap-4 sm:grid-cols-3">
            <Field id="city" label="City" required error={state.errors?.city}>
              <Input
                id="city"
                name="city"
                key={`city-${selectedAddressId}`}
                defaultValue={field("city", activeAddress?.city)}
                autoComplete="address-level2"
                required
                invalid={!!state.errors?.city}
              />
            </Field>
            <Field id="province" label="Province" required error={state.errors?.province}>
              <Select
                id="province"
                name="province"
                key={`province-${selectedAddressId}`}
                defaultValue={field("province", activeAddress?.province)}
                required
                invalid={!!state.errors?.province}
              >
                <option value="">Select…</option>
                {PROVINCES.map((province) => (
                  <option key={province} value={province}>
                    {province}
                  </option>
                ))}
              </Select>
            </Field>
            <Field id="postalCode" label="Postal code">
              <Input
                id="postalCode"
                name="postalCode"
                key={`postal-${selectedAddressId}`}
                defaultValue={field("postalCode", activeAddress?.postalCode)}
                autoComplete="postal-code"
              />
            </Field>
          </div>

          <Field id="notes" label="Order notes (optional)" className="mt-4">
            <Textarea
              id="notes"
              name="notes"
              defaultValue={field("notes")}
              placeholder="Delivery instructions, a landmark, a preferred time…"
              maxLength={500}
            />
          </Field>

          {customer && selectedAddressId === "new" && (
            <div className="mt-4">
              <Checkbox id="saveAddress" name="saveAddress" label="Save this address to my account" />
            </div>
          )}
        </section>

        {/* --- Payment ------------------------------------------------- */}
        <section aria-labelledby="payment-heading">
          <h2 id="payment-heading" className="mb-4 text-[18px]">
            3. Payment
          </h2>

          <fieldset>
            <legend className="sr-only">Choose a payment method</legend>
            <div className="space-y-2.5">
              {paymentOptions.map((option) => (
                <label
                  key={option.method}
                  className={cn(
                    "flex gap-3 border bg-white p-4 transition-colors",
                    option.available ? "cursor-pointer" : "cursor-not-allowed opacity-55",
                    paymentMethod === option.method && option.available
                      ? "border-espresso"
                      : "border-taupe hover:border-charcoal",
                  )}
                >
                  <input
                    type="radio"
                    name="paymentMethod"
                    value={option.method}
                    checked={paymentMethod === option.method}
                    disabled={!option.available}
                    onChange={() => setPaymentMethod(option.method)}
                    className="mt-0.5 h-4 w-4 shrink-0 accent-espresso"
                  />
                  <span className="min-w-0">
                    <span className="block text-[14px] font-medium text-espresso">{option.label}</span>
                    <span className="mt-0.5 block text-[13px] text-charcoal">{option.description}</span>
                    {!option.available && (
                      <span className="mt-1.5 block text-[12px] text-charcoal-light">
                        Not available yet — this payment method still needs to be set up.
                      </span>
                    )}
                  </span>
                </label>
              ))}
            </div>
          </fieldset>

          {state.errors?.paymentMethod && (
            <p role="alert" className="mt-2 text-[12px] text-danger">
              {state.errors.paymentMethod}
            </p>
          )}

          {paymentMethod === "BANK_TRANSFER" && bankDetails && (
            <Alert tone="info" title="Bank transfer details" className="mt-4">
              <p>Place the order first, then transfer the total to:</p>
              <ul className="mt-2 space-y-0.5">
                <li>Bank: {bankDetails.bankName}</li>
                <li>Account title: {bankDetails.accountTitle}</li>
                <li>Account number: {bankDetails.accountNumber}</li>
                {bankDetails.iban && <li>IBAN: {bankDetails.iban}</li>}
              </ul>
              <p className="mt-2">Send us the transfer reference and we will confirm your order.</p>
            </Alert>
          )}
        </section>
      </div>

      {/* --- Summary -------------------------------------------------- */}
      <aside aria-label="Order summary" className="lg:sticky lg:top-24 lg:self-start">
        <div className="border border-taupe bg-white">
          <div className="border-b border-taupe px-5 py-4">
            <h2 className="text-[13px] font-medium uppercase tracking-[0.14em] text-espresso">
              Order summary
            </h2>
          </div>

          <ul className="max-h-72 divide-y divide-taupe overflow-y-auto px-5">
            {cart.lines.map((line) => (
              <li key={line.itemId} className="flex gap-3 py-3">
                <span className="relative h-20 w-15 shrink-0 overflow-hidden bg-ivory-deep">
                  <Image src={line.image} alt="" fill sizes="60px" className="object-cover" />
                  <span className="absolute right-0 top-0 flex h-5 w-5 items-center justify-center bg-espresso text-[10px] text-ivory">
                    {line.quantity}
                  </span>
                </span>
                <span className="min-w-0 flex-1">
                  <span className="block truncate text-[13px] text-espresso">{line.name}</span>
                  <span className="block text-[12px] text-charcoal">
                    {line.size} · {line.color}
                  </span>
                </span>
                <span className="text-[13px] text-espresso">{formatPrice(line.lineTotal)}</span>
              </li>
            ))}
          </ul>

          <div className="border-t border-taupe px-5 py-4">
            {appliedCoupon ? (
              <div className="flex items-center justify-between gap-2 border border-success/30 bg-success-soft px-3 py-2.5">
                <span className="flex items-center gap-2 text-[13px] text-success">
                  <Tag aria-hidden className="h-3.5 w-3.5" />
                  {appliedCoupon.code} applied
                </span>
                <button
                  type="button"
                  onClick={removeCoupon}
                  aria-label="Remove discount code"
                  className="p-1 text-charcoal hover:text-espresso"
                >
                  <X aria-hidden className="h-3.5 w-3.5" />
                </button>
              </div>
            ) : (
              <>
                <label htmlFor="coupon" className="mb-1.5 block text-[12px] uppercase tracking-[0.1em] text-charcoal">
                  Discount code
                </label>
                <div className="flex gap-2">
                  <Input
                    id="coupon"
                    value={couponInput}
                    onChange={(event) => setCouponInput(event.target.value.toUpperCase())}
                    placeholder="Enter code"
                    className="h-10"
                  />
                  <Button
                    type="button"
                    variant="outline"
                    size="sm"
                    onClick={applyCoupon}
                    disabled={couponPending || !couponInput.trim()}
                    className="h-10 shrink-0"
                  >
                    {couponPending ? <Loader2 aria-hidden className="h-3.5 w-3.5 animate-spin" /> : "Apply"}
                  </Button>
                </div>
              </>
            )}
            {couponMessage && !appliedCoupon && (
              <p role="alert" className="mt-2 text-[12px] text-danger">
                {couponMessage}
              </p>
            )}
            {state.errors?.couponCode && (
              <p role="alert" className="mt-2 text-[12px] text-danger">
                {state.errors.couponCode}
              </p>
            )}
          </div>

          <div className="border-t border-taupe px-5 py-4">
            <dl className="space-y-2 text-[13.5px]">
              <div className="flex justify-between">
                <dt className="text-charcoal">Subtotal</dt>
                <dd className="text-espresso">{formatPrice(cart.subtotal)}</dd>
              </div>
              {discount > 0 && (
                <div className="flex justify-between">
                  <dt className="text-charcoal">Discount</dt>
                  <dd className="text-success">− {formatPrice(discount)}</dd>
                </div>
              )}
              <div className="flex justify-between">
                <dt className="text-charcoal">Delivery</dt>
                <dd className="text-espresso">{shipping === 0 ? "Free" : formatPrice(shipping)}</dd>
              </div>
              <div className="flex justify-between border-t border-taupe pt-2.5 text-[17px]">
                <dt className="font-medium text-espresso">Total</dt>
                <dd className="font-medium text-espresso">{formatPrice(total)}</dd>
              </div>
            </dl>

            <p className="mt-3 flex items-start gap-1.5 text-[11px] text-charcoal-light">
              <Info aria-hidden className="mt-0.5 h-3 w-3 shrink-0" />
              Final totals are confirmed on our server when the order is placed.
            </p>

            <Button
              type="submit"
              size="lg"
              fullWidth
              loading={pending}
              disabled={cart.hasStockIssues}
              className="mt-4"
            >
              Place order
            </Button>

            <p className="mt-3 text-center text-[11px] text-charcoal-light">
              By placing this order you agree to our{" "}
              <Link href="/terms" className="underline underline-offset-2">
                Terms &amp; Conditions
              </Link>
              .
            </p>
          </div>
        </div>
      </aside>
    </form>
  );
}
