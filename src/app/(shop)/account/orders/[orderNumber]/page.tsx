import type { Metadata } from "next";
import { notFound } from "next/navigation";
import Link from "next/link";
import { requireUser } from "@/lib/auth";
import { getUserOrder } from "@/server/account";
import { OrderDetail } from "@/components/account/order-detail";
import { isCustomerCancellable } from "@/server/orders";

export const metadata: Metadata = {
  title: "Order Details",
  robots: { index: false, follow: false },
};

export default async function OrderDetailPage({
  params,
}: {
  params: Promise<{ orderNumber: string }>;
}) {
  const user = await requireUser();
  const { orderNumber } = await params;
  const order = await getUserOrder(user.id, orderNumber);

  if (!order) notFound();

  return (
    <div>
      <Link
        href="/account/orders"
        className="mb-5 inline-block text-[12px] uppercase tracking-[0.1em] text-charcoal underline-offset-2 hover:text-espresso hover:underline"
      >
        ← Back to orders
      </Link>
      <OrderDetail order={order} canCancel={isCustomerCancellable(order.status)} />
    </div>
  );
}
