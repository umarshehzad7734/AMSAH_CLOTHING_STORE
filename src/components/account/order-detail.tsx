import Image from "next/image";
import Link from "next/link";
import { Check, Circle } from "lucide-react";
import { OrderStatusBadge, PaymentStatusBadge } from "@/components/account/order-status-badge";
import { CancelOrder } from "@/components/account/cancel-order";
import { Card, CardBody, CardHeader, CardTitle } from "@/components/ui/card";
import { Alert } from "@/components/ui/alert";
import { formatDateTime, formatPrice } from "@/lib/utils";
import { PAYMENT_METHOD_LABELS } from "@/lib/payments.shared";
import type { OrderStatus, PaymentMethod, PaymentStatus } from "@/generated/prisma";
import { cn } from "@/lib/utils";

export type OrderDetailData = {
  orderNumber: string;
  status: OrderStatus;
  createdAt: Date;
  customerName: string;
  customerEmail: string;
  customerPhone: string;
  shippingLine1: string;
  shippingLine2: string | null;
  shippingCity: string;
  shippingProvince: string;
  shippingPostalCode: string | null;
  notes: string | null;
  subtotal: number;
  shippingAmount: number;
  discountAmount: number;
  total: number;
  couponCode: string | null;
  trackingNumber: string | null;
  courier: string | null;
  items: {
    id: string;
    productName: string;
    productSlug: string;
    imageUrl: string | null;
    size: string;
    color: string;
    sku: string;
    unitPrice: number;
    quantity: number;
    lineTotal: number;
  }[];
  payment: { method: PaymentMethod; status: PaymentStatus; reference: string | null } | null;
  events: { id: string; label: string; note: string | null; createdAt: Date }[];
};

/** The progress track a normal (non-cancelled) order moves along. */
const TRACK: OrderStatus[] = ["PENDING", "CONFIRMED", "PROCESSING", "SHIPPED", "DELIVERED"];
const TRACK_LABELS: Record<string, string> = {
  PENDING: "Order placed",
  CONFIRMED: "Confirmed",
  PROCESSING: "Being prepared",
  SHIPPED: "Shipped",
  DELIVERED: "Delivered",
};

export function OrderDetail({
  order,
  canCancel = false,
}: {
  order: OrderDetailData;
  /** Shows the customer-facing cancel button. Never shown in the admin view. */
  canCancel?: boolean;
}) {
  const currentIndex = TRACK.indexOf(order.status);
  const isTerminal = order.status === "CANCELLED" || order.status === "RETURNED";

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div>
          <h2 className="text-[22px]">Order {order.orderNumber}</h2>
          <p className="mt-1 text-[13px] text-charcoal">Placed {formatDateTime(order.createdAt)}</p>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <OrderStatusBadge status={order.status} />
          {order.payment && <PaymentStatusBadge status={order.payment.status} />}
          {canCancel && <CancelOrder orderNumber={order.orderNumber} />}
        </div>
      </div>

      {isTerminal ? (
        <Alert tone={order.status === "CANCELLED" ? "danger" : "info"}>
          This order was {order.status === "CANCELLED" ? "cancelled" : "returned"}. Get in touch if
          you have any questions about it.
        </Alert>
      ) : (
        <Card>
          <CardBody>
            <ol className="grid gap-4 sm:grid-cols-5">
              {TRACK.map((step, index) => {
                const done = index <= currentIndex;
                const active = index === currentIndex;
                return (
                  <li key={step} className="flex items-start gap-2.5 sm:flex-col sm:gap-2">
                    <span
                      className={cn(
                        "flex h-6 w-6 shrink-0 items-center justify-center rounded-full border",
                        done ? "border-espresso bg-espresso text-ivory" : "border-taupe text-taupe",
                      )}
                    >
                      {done ? (
                        <Check aria-hidden className="h-3 w-3" />
                      ) : (
                        <Circle aria-hidden className="h-2 w-2 fill-current" />
                      )}
                    </span>
                    <span
                      className={cn(
                        "text-[12px] leading-tight",
                        active ? "font-medium text-espresso" : done ? "text-charcoal" : "text-charcoal-light",
                      )}
                    >
                      {TRACK_LABELS[step]}
                    </span>
                  </li>
                );
              })}
            </ol>

            {order.trackingNumber && (
              <p className="mt-5 border-t border-taupe pt-4 text-[13px] text-charcoal">
                Tracking number: <span className="font-medium text-espresso">{order.trackingNumber}</span>
                {order.courier && <> · Courier: <span className="text-espresso">{order.courier}</span></>}
              </p>
            )}
          </CardBody>
        </Card>
      )}

      <Card>
        <CardHeader>
          <CardTitle>Items</CardTitle>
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
                  <p className="mt-0.5 text-[11px] text-charcoal-light">SKU: {item.sku}</p>
                </div>
                <div className="text-right">
                  <p className="text-[14px] font-medium text-espresso">{formatPrice(item.lineTotal)}</p>
                  {item.quantity > 1 && (
                    <p className="text-[12px] text-charcoal-light">{formatPrice(item.unitPrice)} each</p>
                  )}
                </div>
              </li>
            ))}
          </ul>
        </CardBody>
      </Card>

      <div className="grid gap-4 lg:grid-cols-2">
        <Card>
          <CardHeader>
            <CardTitle>Delivery</CardTitle>
          </CardHeader>
          <CardBody className="space-y-1 text-[13.5px] text-charcoal">
            <p className="font-medium text-espresso">{order.customerName}</p>
            <p>{order.shippingLine1}</p>
            {order.shippingLine2 && <p>{order.shippingLine2}</p>}
            <p>
              {order.shippingCity}, {order.shippingProvince}
              {order.shippingPostalCode ? ` ${order.shippingPostalCode}` : ""}
            </p>
            <p className="pt-2">{order.customerPhone}</p>
            <p>{order.customerEmail}</p>
            {order.notes && (
              <p className="pt-2 border-t border-taupe mt-2">
                <span className="text-charcoal-light">Note: </span>
                {order.notes}
              </p>
            )}
          </CardBody>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle>Payment & totals</CardTitle>
          </CardHeader>
          <CardBody>
            {order.payment && (
              <p className="mb-3 text-[13.5px] text-charcoal">
                Method:{" "}
                <span className="text-espresso">{PAYMENT_METHOD_LABELS[order.payment.method]}</span>
                {order.payment.reference && (
                  <>
                    <br />
                    Reference: <span className="text-espresso">{order.payment.reference}</span>
                  </>
                )}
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
              <div className="flex justify-between border-t border-taupe pt-2 text-[16px]">
                <dt className="font-medium text-espresso">Total</dt>
                <dd className="font-medium text-espresso">{formatPrice(order.total)}</dd>
              </div>
            </dl>
          </CardBody>
        </Card>
      </div>

      {order.events.length > 0 && (
        <Card>
          <CardHeader>
            <CardTitle>History</CardTitle>
          </CardHeader>
          <CardBody>
            <ol className="space-y-3">
              {order.events.map((event) => (
                <li key={event.id} className="flex gap-3 text-[13px]">
                  <span className="mt-1.5 h-1.5 w-1.5 shrink-0 rounded-full bg-taupe" aria-hidden />
                  <div>
                    <p className="text-espresso">{event.label}</p>
                    {event.note && <p className="text-charcoal">{event.note}</p>}
                    <p className="text-[12px] text-charcoal-light">{formatDateTime(event.createdAt)}</p>
                  </div>
                </li>
              ))}
            </ol>
          </CardBody>
        </Card>
      )}
    </div>
  );
}
