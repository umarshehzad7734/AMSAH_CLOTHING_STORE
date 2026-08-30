import type { Metadata } from "next";
import { notFound } from "next/navigation";
import Link from "next/link";
import { requireAdmin } from "@/lib/auth";
import { getAdminOrder } from "@/server/admin";
import { OrderDetail } from "@/components/account/order-detail";
import { OrderStatusPanel, PaymentStatusPanel } from "@/components/admin/order-management";

export const metadata: Metadata = { title: "Order" };
export const dynamic = "force-dynamic";

export default async function AdminOrderPage({
  params,
}: {
  params: Promise<{ orderNumber: string }>;
}) {
  await requireAdmin();
  const { orderNumber } = await params;
  const order = await getAdminOrder(orderNumber);
  if (!order) notFound();

  return (
    <>
      <Link
        href="/admin/orders"
        className="mb-5 inline-block text-[12px] uppercase tracking-[0.1em] text-charcoal underline-offset-2 hover:text-espresso hover:underline"
      >
        ← Back to orders
      </Link>

      <div className="grid gap-6 xl:grid-cols-[1.7fr_1fr]">
        <div>
          <OrderDetail order={order} />
        </div>

        <div className="space-y-4">
          {order.user && (
            <div className="border border-taupe bg-white p-4 text-[13px]">
              <p className="text-[11px] uppercase tracking-[0.12em] text-charcoal">Customer account</p>
              <Link
                href={`/admin/customers/${order.user.id}`}
                className="mt-1.5 block text-espresso underline underline-offset-2"
              >
                {order.user.name}
              </Link>
              <p className="text-charcoal-light">{order.user.email}</p>
            </div>
          )}
          {!order.user && (
            <div className="border border-taupe bg-white p-4 text-[13px] text-charcoal">
              <p className="text-[11px] uppercase tracking-[0.12em]">Customer account</p>
              <p className="mt-1.5">Guest checkout — no account attached.</p>
            </div>
          )}

          <OrderStatusPanel
            orderId={order.id}
            status={order.status}
            trackingNumber={order.trackingNumber}
            courier={order.courier}
          />

          {order.payment && (
            <PaymentStatusPanel
              orderId={order.id}
              status={order.payment.status}
              reference={order.payment.reference}
            />
          )}
        </div>
      </div>
    </>
  );
}
