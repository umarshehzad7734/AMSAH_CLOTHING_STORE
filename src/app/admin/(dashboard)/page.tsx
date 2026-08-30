import type { Metadata } from "next";
import Link from "next/link";
import Image from "next/image";
import { requireAdmin } from "@/lib/auth";
import { getDashboardStats, getRecentOrders, getRevenueSeries, getTopProducts } from "@/server/admin";
import { AdminPageHeader, AdminTable, StatCard, Td, Th } from "@/components/admin/admin-ui";
import { RevenueChart } from "@/components/admin/revenue-chart";
import { OrderStatusBadge, PaymentStatusBadge } from "@/components/account/order-status-badge";
import { formatDate, formatPrice } from "@/lib/utils";

export const metadata: Metadata = { title: "Dashboard" };
export const dynamic = "force-dynamic";

export default async function AdminDashboard() {
  await requireAdmin();

  const [stats, series, recent, top] = await Promise.all([
    getDashboardStats(),
    getRevenueSeries(14),
    getRecentOrders(8),
    getTopProducts(5),
  ]);

  return (
    <>
      <AdminPageHeader
        title="Dashboard"
        description="Everything happening in the store right now."
      />

      <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-4">
        <StatCard label="Revenue (all time)" value={formatPrice(stats.revenueAll)} hint="Excludes cancelled and returned" />
        <StatCard label="Revenue this month" value={formatPrice(stats.revenueMonth)} />
        <StatCard label="Total orders" value={stats.orderCount} href="/admin/orders" />
        <StatCard
          label="Needs attention"
          value={stats.pendingCount}
          hint="Pending, confirmed or processing"
          href="/admin/orders?status=PENDING"
          tone={stats.pendingCount > 0 ? "warning" : "default"}
        />
      </div>

      <div className="mt-3 grid gap-3 sm:grid-cols-2 xl:grid-cols-4">
        <StatCard label="Delivered" value={stats.deliveredCount} tone="success" />
        <StatCard label="Customers" value={stats.customerCount} href="/admin/customers" />
        <StatCard label="Active products" value={stats.productCount} hint={`${stats.draftCount} draft`} href="/admin/products" />
        <StatCard
          label="Low or out of stock"
          value={`${stats.lowStockCount} / ${stats.outOfStockCount}`}
          hint="Low / out of stock variants"
          href="/admin/inventory?filter=low"
          tone={stats.outOfStockCount > 0 ? "danger" : stats.lowStockCount > 0 ? "warning" : "default"}
        />
      </div>

      <div className="mt-6">
        <RevenueChart data={series} />
      </div>

      <div className="mt-6 grid gap-6 xl:grid-cols-[1.6fr_1fr]">
        <section>
          <div className="mb-3 flex items-center justify-between">
            <h2 className="text-[16px]">Recent orders</h2>
            <Link href="/admin/orders" className="text-[12px] text-espresso underline underline-offset-2">
              View all
            </Link>
          </div>

          <AdminTable
            head={
              <>
                <Th>Order</Th>
                <Th>Customer</Th>
                <Th>Total</Th>
                <Th>Status</Th>
                <Th>Payment</Th>
                <Th>Date</Th>
              </>
            }
            empty={
              recent.length === 0 ? (
                <p className="px-4 py-8 text-center text-[13px] text-charcoal">No orders yet.</p>
              ) : undefined
            }
          >
            {recent.map((order) => (
              <tr key={order.id} className="hover:bg-ivory">
                <Td>
                  <Link
                    href={`/admin/orders/${order.orderNumber}`}
                    className="font-medium text-espresso underline-offset-2 hover:underline"
                  >
                    {order.orderNumber}
                  </Link>
                </Td>
                <Td>
                  <span className="block text-espresso">{order.customerName}</span>
                  <span className="block text-[12px] text-charcoal-light">{order.customerEmail}</span>
                </Td>
                <Td className="text-espresso">{formatPrice(order.total)}</Td>
                <Td><OrderStatusBadge status={order.status} /></Td>
                <Td>{order.payment && <PaymentStatusBadge status={order.payment.status} />}</Td>
                <Td>{formatDate(order.createdAt)}</Td>
              </tr>
            ))}
          </AdminTable>
        </section>

        <section>
          <h2 className="mb-3 text-[16px]">Best selling</h2>
          <div className="border border-taupe bg-white">
            {top.length === 0 ? (
              <p className="px-4 py-8 text-center text-[13px] text-charcoal">
                Nothing sold yet.
              </p>
            ) : (
              <ul className="divide-y divide-taupe">
                {top.map((product) => (
                  <li key={product.id} className="flex items-center gap-3 p-3">
                    <span className="relative h-14 w-11 shrink-0 overflow-hidden bg-ivory-deep">
                      {product.images[0] && (
                        <Image src={product.images[0].url} alt="" fill sizes="44px" className="object-cover" />
                      )}
                    </span>
                    <span className="min-w-0 flex-1">
                      <Link
                        href={`/products/${product.slug}`}
                        className="block truncate text-[13px] text-espresso hover:text-charcoal"
                      >
                        {product.name}
                      </Link>
                      <span className="block text-[12px] text-charcoal">
                        {formatPrice(product.salePrice ?? product.price)}
                      </span>
                    </span>
                    <span className="shrink-0 text-[13px] font-medium text-espresso">
                      {product.soldCount}
                    </span>
                  </li>
                ))}
              </ul>
            )}
          </div>

          <div className="mt-4 grid gap-3">
            <StatCard
              label="Unread messages"
              value={stats.unreadMessages}
              href="/admin/messages"
              tone={stats.unreadMessages > 0 ? "warning" : "default"}
            />
            <StatCard label="Newsletter subscribers" value={stats.newsletterCount} />
          </div>
        </section>
      </div>
    </>
  );
}
