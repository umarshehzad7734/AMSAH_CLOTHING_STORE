import type { Metadata } from "next";
import Link from "next/link";
import Image from "next/image";
import { Package } from "lucide-react";
import { requireUser } from "@/lib/auth";
import { getUserOrders } from "@/server/account";
import { EmptyState } from "@/components/ui/empty-state";
import { ButtonLink } from "@/components/ui/button";
import { OrderStatusBadge, PaymentStatusBadge } from "@/components/account/order-status-badge";
import { formatDate, formatPrice } from "@/lib/utils";

export const metadata: Metadata = {
  title: "Your Orders",
  robots: { index: false, follow: false },
};

export default async function OrdersPage() {
  const user = await requireUser();
  const orders = await getUserOrders(user.id);

  if (orders.length === 0) {
    return (
      <EmptyState
        icon={Package}
        title="No orders yet"
        description="When you place an order it will appear here, with live status updates."
        action={<ButtonLink href="/shop">Start shopping</ButtonLink>}
      />
    );
  }

  return (
    <div className="space-y-4">
      <h2 className="text-[20px]">Your orders</h2>

      <ul className="space-y-4">
        {orders.map((order) => (
          <li key={order.id} className="border border-taupe bg-white">
            <div className="flex flex-wrap items-center justify-between gap-3 border-b border-taupe px-4 py-3.5">
              <div>
                <Link
                  href={`/account/orders/${order.orderNumber}`}
                  className="text-[14px] font-medium text-espresso underline-offset-2 hover:underline"
                >
                  {order.orderNumber}
                </Link>
                <p className="mt-0.5 text-[12px] text-charcoal">Placed {formatDate(order.createdAt)}</p>
              </div>
              <div className="flex flex-wrap items-center gap-2">
                <OrderStatusBadge status={order.status} />
                {order.payment && <PaymentStatusBadge status={order.payment.status} />}
              </div>
            </div>

            <div className="flex flex-wrap items-center gap-4 px-4 py-4">
              <ul className="flex -space-x-3">
                {order.items.slice(0, 4).map((item) => (
                  <li
                    key={item.id}
                    className="relative h-16 w-12 overflow-hidden border border-white bg-ivory-deep"
                  >
                    {item.imageUrl && (
                      <Image src={item.imageUrl} alt="" fill sizes="48px" className="object-cover" />
                    )}
                  </li>
                ))}
                {order.items.length > 4 && (
                  <li className="flex h-16 w-12 items-center justify-center border border-white bg-taupe/50 text-[11px] text-charcoal">
                    +{order.items.length - 4}
                  </li>
                )}
              </ul>

              <div className="ml-auto text-right">
                <p className="text-[12px] text-charcoal">
                  {order.items.length} item{order.items.length === 1 ? "" : "s"}
                </p>
                <p className="text-[16px] font-medium text-espresso">{formatPrice(order.total)}</p>
              </div>

              <ButtonLink href={`/account/orders/${order.orderNumber}`} variant="outline" size="sm">
                View details
              </ButtonLink>
            </div>
          </li>
        ))}
      </ul>
    </div>
  );
}
