import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { requireAdmin } from "@/lib/auth";
import { getCustomer } from "@/server/admin";
import { AdminPageHeader, AdminTable, StatCard, Td, Th } from "@/components/admin/admin-ui";
import { CustomerActions } from "@/components/admin/customer-actions";
import { Card, CardBody, CardHeader, CardTitle } from "@/components/ui/card";
import { OrderStatusBadge } from "@/components/account/order-status-badge";
import { Badge } from "@/components/ui/badge";
import { formatDate, formatPrice } from "@/lib/utils";

export const metadata: Metadata = { title: "Customer" };
export const dynamic = "force-dynamic";

export default async function AdminCustomerPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  await requireAdmin();
  const { id } = await params;
  const customer = await getCustomer(id);
  if (!customer) notFound();

  const paidOrders = customer.orders.filter(
    (order) => order.status !== "CANCELLED" && order.status !== "RETURNED",
  );
  const lifetimeValue = paidOrders.reduce((sum, order) => sum + order.total, 0);

  return (
    <>
      <Link
        href="/admin/customers"
        className="mb-4 inline-block text-[12px] uppercase tracking-[0.1em] text-charcoal underline-offset-2 hover:text-espresso hover:underline"
      >
        ← Back to customers
      </Link>

      <AdminPageHeader
        title={customer.name}
        description={customer.email}
        action={<CustomerActions userId={customer.id} isActive={customer.isActive} />}
      />

      {!customer.isActive && (
        <div className="mb-5">
          <Badge tone="danger">This account is deactivated and cannot sign in</Badge>
        </div>
      )}

      <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-4">
        <StatCard label="Orders" value={customer.orders.length} />
        <StatCard label="Lifetime value" value={formatPrice(lifetimeValue)} />
        <StatCard label="Addresses" value={customer.addresses.length} />
        <StatCard label="Joined" value={formatDate(customer.createdAt)} />
      </div>

      <div className="mt-6 grid gap-6 xl:grid-cols-[1.6fr_1fr]">
        <section>
          <h2 className="mb-3 text-[16px]">Orders</h2>
          <AdminTable
            head={
              <>
                <Th>Order</Th>
                <Th>Items</Th>
                <Th>Total</Th>
                <Th>Status</Th>
                <Th>Date</Th>
              </>
            }
            empty={
              customer.orders.length === 0 ? (
                <p className="px-4 py-8 text-center text-[13px] text-charcoal">
                  This customer has not ordered yet.
                </p>
              ) : undefined
            }
          >
            {customer.orders.map((order) => (
              <tr key={order.id} className="hover:bg-ivory">
                <Td>
                  <Link
                    href={`/admin/orders/${order.orderNumber}`}
                    className="font-medium text-espresso underline-offset-2 hover:underline"
                  >
                    {order.orderNumber}
                  </Link>
                </Td>
                <Td>{order.items.length}</Td>
                <Td className="text-espresso">{formatPrice(order.total)}</Td>
                <Td><OrderStatusBadge status={order.status} /></Td>
                <Td>{formatDate(order.createdAt)}</Td>
              </tr>
            ))}
          </AdminTable>
        </section>

        <section>
          <h2 className="mb-3 text-[16px]">Addresses</h2>
          {customer.addresses.length === 0 ? (
            <Card>
              <CardBody className="py-8 text-center text-[13px] text-charcoal">
                No saved addresses.
              </CardBody>
            </Card>
          ) : (
            <ul className="space-y-3">
              {customer.addresses.map((address) => (
                <li key={address.id}>
                  <Card>
                    <CardHeader className="flex items-center justify-between gap-2 py-3">
                      <CardTitle className="text-[13px] uppercase tracking-[0.1em]">
                        {address.label}
                      </CardTitle>
                      {address.isDefault && <Badge tone="gold">Default</Badge>}
                    </CardHeader>
                    <CardBody className="space-y-0.5 text-[13px] text-charcoal">
                      <p className="text-espresso">{address.fullName}</p>
                      <p>{address.line1}</p>
                      {address.line2 && <p>{address.line2}</p>}
                      <p>
                        {address.city}, {address.province}
                        {address.postalCode ? ` ${address.postalCode}` : ""}
                      </p>
                      <p className="pt-1">{address.phone}</p>
                    </CardBody>
                  </Card>
                </li>
              ))}
            </ul>
          )}
        </section>
      </div>
    </>
  );
}
