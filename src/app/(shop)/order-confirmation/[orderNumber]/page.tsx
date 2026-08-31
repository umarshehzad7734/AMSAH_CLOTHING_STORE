import type { Metadata } from "next";
import { notFound, redirect } from "next/navigation";
import Image from "next/image";
import Link from "next/link";
import { Check, Mail, MessageCircle, Truck } from "lucide-react";
import { getOrderByNumber } from "@/server/orders";
import { browserPlacedOrder } from "@/lib/order-access";
import { getCurrentUser } from "@/lib/auth";
import { getBankTransferDetails } from "@/lib/payments";
import { PAYMENT_METHOD_LABELS } from "@/lib/payments.shared";
import { ButtonLink } from "@/components/ui/button";
import { Card, CardBody, CardHeader, CardTitle } from "@/components/ui/card";
import { Alert } from "@/components/ui/alert";
import { commerceConfig, siteConfig } from "@/config/site";
import { formatDate, formatPrice } from "@/lib/utils";

export const metadata: Metadata = {
  title: "Order Confirmed",
  robots: { index: false, follow: false },
};

export default async function OrderConfirmationPage({
  params,
}: {
  params: Promise<{ orderNumber: string }>;
}) {
  const { orderNumber } = await params;
  const order = await getOrderByNumber(orderNumber);
  if (!order) notFound();

  // This page carries the customer's address and phone number, so an order
  // number on its own is not enough to see it. Either the order belongs to the
  // signed-in customer, or this is the browser that placed it. Anyone else is
  // sent to order tracking, which also asks for the checkout email.
  const [user, placedHere] = await Promise.all([
    getCurrentUser(),
    browserPlacedOrder(orderNumber),
  ]);
  const mayView = placedHere || (!!user && (order.userId === user.id || user.role === "ADMIN"));
  if (!mayView) redirect(`/track-order?order=${encodeURIComponent(order.orderNumber)}`);

  const bank = order.payment?.method === "BANK_TRANSFER" ? getBankTransferDetails() : null;

  return (
    <div className="container-amsah py-12 sm:py-16">
      <div className="mx-auto max-w-3xl">
        <div className="text-center">
          <span className="mx-auto mb-5 flex h-14 w-14 items-center justify-center rounded-full bg-success-soft">
            <Check aria-hidden className="h-6 w-6 text-success" />
          </span>
          <p className="eyebrow mb-2">Order placed</p>
          <h1 className="text-[32px] sm:text-[40px]">Thank you{order.customerName ? `, ${order.customerName.split(" ")[0]}` : ""}</h1>
          <p className="mt-3 text-[15px] text-charcoal">
            Your order has been received. Keep your order number safe — you can use it to track your
            delivery at any time.
          </p>
          <p className="mt-5 inline-block border border-taupe bg-white px-5 py-2.5 font-display text-[24px] tracking-[0.08em] text-espresso">
            {order.orderNumber}
          </p>
          <p className="mt-2 text-[12px] text-charcoal-light">Placed on {formatDate(order.createdAt)}</p>
        </div>

        {bank && (
          <Alert tone="info" title="Complete your bank transfer" className="mt-8">
            <p>Transfer {formatPrice(order.total)} to:</p>
            <ul className="mt-2 space-y-0.5">
              <li>Bank: {bank.bankName}</li>
              <li>Account title: {bank.accountTitle}</li>
              <li>Account number: {bank.accountNumber}</li>
              {bank.iban && <li>IBAN: {bank.iban}</li>}
            </ul>
            <p className="mt-2">
              Quote your order number <strong>{order.orderNumber}</strong> as the reference, then send us
              the receipt. We will confirm your order once the transfer is verified.
            </p>
          </Alert>
        )}

        {order.payment?.method === "COD" && (
          <Alert tone="info" className="mt-8">
            Please keep {formatPrice(order.total)} ready in cash — the courier will collect it when
            your order arrives.
          </Alert>
        )}

        <Card className="mt-8">
          <CardHeader>
            <CardTitle>What you ordered</CardTitle>
          </CardHeader>
          <CardBody className="p-0">
            <ul className="divide-y divide-taupe">
              {order.items.map((item) => (
                <li key={item.id} className="flex gap-4 p-4">
                  <Link
                    href={`/products/${item.productSlug}`}
                    className="relative h-24 w-18 shrink-0 overflow-hidden bg-ivory-deep"
                  >
                    {item.imageUrl && (
                      <Image src={item.imageUrl} alt="" fill sizes="72px" className="object-cover" />
                    )}
                  </Link>
                  <div className="min-w-0 flex-1">
                    <Link
                      href={`/products/${item.productSlug}`}
                      className="text-[14px] text-espresso hover:text-charcoal"
                    >
                      {item.productName}
                    </Link>
                    <p className="mt-1 text-[12px] text-charcoal">
                      {item.size} · {item.color} · Qty {item.quantity}
                    </p>
                  </div>
                  <p className="text-[14px] font-medium text-espresso">{formatPrice(item.lineTotal)}</p>
                </li>
              ))}
            </ul>
          </CardBody>
        </Card>

        <div className="mt-4 grid gap-4 sm:grid-cols-2">
          <Card>
            <CardHeader>
              <CardTitle>Delivering to</CardTitle>
            </CardHeader>
            <CardBody className="space-y-0.5 text-[13.5px] text-charcoal">
              <p className="text-espresso">{order.customerName}</p>
              <p>{order.shippingLine1}</p>
              {order.shippingLine2 && <p>{order.shippingLine2}</p>}
              <p>
                {order.shippingCity}, {order.shippingProvince}
                {order.shippingPostalCode ? ` ${order.shippingPostalCode}` : ""}
              </p>
              <p className="pt-2">{order.customerPhone}</p>
              <p>{order.customerEmail}</p>
            </CardBody>
          </Card>

          <Card>
            <CardHeader>
              <CardTitle>Totals</CardTitle>
            </CardHeader>
            <CardBody>
              {order.payment && (
                <p className="mb-3 text-[13.5px] text-charcoal">
                  Paying by{" "}
                  <span className="text-espresso">{PAYMENT_METHOD_LABELS[order.payment.method]}</span>
                </p>
              )}
              <dl className="space-y-2 text-[13.5px]">
                <div className="flex justify-between">
                  <dt className="text-charcoal">Subtotal</dt>
                  <dd className="text-espresso">{formatPrice(order.subtotal)}</dd>
                </div>
                {order.discountAmount > 0 && (
                  <div className="flex justify-between">
                    <dt className="text-charcoal">
                      Discount{order.couponCode ? ` (${order.couponCode})` : ""}
                    </dt>
                    <dd className="text-success">− {formatPrice(order.discountAmount)}</dd>
                  </div>
                )}
                <div className="flex justify-between">
                  <dt className="text-charcoal">Delivery</dt>
                  <dd className="text-espresso">
                    {order.shippingAmount === 0 ? "Free" : formatPrice(order.shippingAmount)}
                  </dd>
                </div>
                <div className="flex justify-between border-t border-taupe pt-2 text-[17px]">
                  <dt className="font-medium text-espresso">Total</dt>
                  <dd className="font-medium text-espresso">{formatPrice(order.total)}</dd>
                </div>
              </dl>
            </CardBody>
          </Card>
        </div>

        <section aria-labelledby="next-heading" className="mt-8 border border-taupe bg-white p-5 sm:p-6">
          <h2 id="next-heading" className="text-[13px] font-medium uppercase tracking-[0.14em] text-espresso">
            What happens next
          </h2>
          <ol className="mt-4 space-y-3.5 text-[13.5px] text-charcoal">
            <li className="flex gap-3">
              <Check aria-hidden className="mt-0.5 h-4 w-4 shrink-0 text-success" />
              <span>We are reviewing your order and will confirm it shortly.</span>
            </li>
            <li className="flex gap-3">
              <Truck aria-hidden className="mt-0.5 h-4 w-4 shrink-0 text-charcoal-light" />
              <span>
                Once dispatched, delivery usually takes {commerceConfig.estimatedDeliveryDays.min}–
                {commerceConfig.estimatedDeliveryDays.max} working days.
              </span>
            </li>
            <li className="flex gap-3">
              <Mail aria-hidden className="mt-0.5 h-4 w-4 shrink-0 text-charcoal-light" />
              <span>
                Track your order any time using your order number and email on the{" "}
                <Link href="/track-order" className="underline underline-offset-2">
                  order tracking page
                </Link>
                .
              </span>
            </li>
            <li className="flex gap-3">
              <MessageCircle aria-hidden className="mt-0.5 h-4 w-4 shrink-0 text-charcoal-light" />
              <span>
                Questions? Get in touch through our{" "}
                <Link href="/contact" className="underline underline-offset-2">
                  contact page
                </Link>
                .
              </span>
            </li>
          </ol>

          {/* Notification channels are architected but not connected yet. */}
          <p className="mt-4 border-t border-taupe pt-3 text-[12px] text-charcoal-light">
            Email, SMS and WhatsApp notifications are not connected yet, so nothing has been sent
            automatically. {siteConfig.name} will contact you using the details above.
          </p>
        </section>

        <div className="mt-8 flex flex-wrap justify-center gap-3">
          <ButtonLink href={`/track-order?order=${order.orderNumber}`}>Track this order</ButtonLink>
          <ButtonLink href="/shop" variant="outline">
            Continue shopping
          </ButtonLink>
        </div>
      </div>
    </div>
  );
}
