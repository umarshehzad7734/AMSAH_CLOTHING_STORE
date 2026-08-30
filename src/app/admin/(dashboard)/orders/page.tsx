import type { Metadata } from "next";
import Link from "next/link";
import { requireAdmin } from "@/lib/auth";
import { listAdminOrders } from "@/server/admin";
import { AdminPageHeader, AdminTable, Td, Th } from "@/components/admin/admin-ui";
import { AdminFilters } from "@/components/admin/admin-filters";
import { OrderStatusBadge, PaymentStatusBadge } from "@/components/account/order-status-badge";
import { Pagination } from "@/components/product/pagination";
import { baseQueryString, type SearchParams } from "@/lib/catalog-params";
import { formatDate, formatPrice } from "@/lib/utils";
import type { OrderStatus } from "@/generated/prisma";

export const metadata: Metadata = { title: "Orders" };
export const dynamic = "force-dynamic";

const STATUSES: OrderStatus[] = [
  "PENDING", "CONFIRMED", "PROCESSING", "SHIPPED", "DELIVERED", "CANCELLED", "RETURNED",
];

export default async function AdminOrdersPage({
  searchParams,
}: {
  searchParams: Promise<SearchParams>;
}) {
  await requireAdmin();
  const params = await searchParams;

  const statusParam = typeof params.status === "string" ? params.status : undefined;
  const status = STATUSES.includes(statusParam as OrderStatus)
    ? (statusParam as OrderStatus)
    : undefined;

  const result = await listAdminOrders({
    search: typeof params.q === "string" ? params.q : undefined,
    status,
    page: Number(params.page ?? 1) || 1,
  });

  return (
    <>
      <AdminPageHeader
        title="Orders"
        description={`${result.total} order${result.total === 1 ? "" : "s"} in total.`}
      />

      <AdminFilters
        searchPlaceholder="Search by order number, name, email or phone"
        selects={[
          {
            name: "status",
            label: "Status",
            options: [
              { value: "", label: "All statuses" },
              ...STATUSES.map((s) => ({
                value: s,
                label: s.charAt(0) + s.slice(1).toLowerCase(),
              })),
            ],
          },
        ]}
      />

      <div className="mt-5">
        <AdminTable
          head={
            <>
              <Th>Order</Th>
              <Th>Customer</Th>
              <Th>Items</Th>
              <Th>Total</Th>
              <Th>Status</Th>
              <Th>Payment</Th>
              <Th>Placed</Th>
            </>
          }
          empty={
            result.orders.length === 0 ? (
              <p className="px-4 py-10 text-center text-[13px] text-charcoal">
                No orders match those filters.
              </p>
            ) : undefined
          }
        >
          {result.orders.map((order) => (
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
                <span className="block text-[12px] text-charcoal-light">{order.customerPhone}</span>
              </Td>
              <Td>{order.items.reduce((sum, item) => sum + item.quantity, 0)}</Td>
              <Td className="text-espresso">{formatPrice(order.total)}</Td>
              <Td><OrderStatusBadge status={order.status} /></Td>
              <Td>{order.payment && <PaymentStatusBadge status={order.payment.status} />}</Td>
              <Td>{formatDate(order.createdAt)}</Td>
            </tr>
          ))}
        </AdminTable>

        <Pagination
          page={result.page}
          totalPages={result.totalPages}
          baseQuery={baseQueryString(params)}
        />
      </div>
    </>
  );
}
