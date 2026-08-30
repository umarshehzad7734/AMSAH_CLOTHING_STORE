import type { Metadata } from "next";
import Link from "next/link";
import { requireAdmin } from "@/lib/auth";
import { listCustomers } from "@/server/admin";
import { AdminPageHeader, AdminTable, Td, Th } from "@/components/admin/admin-ui";
import { AdminFilters } from "@/components/admin/admin-filters";
import { Badge } from "@/components/ui/badge";
import { formatDate, formatPrice } from "@/lib/utils";

export const metadata: Metadata = { title: "Customers" };
export const dynamic = "force-dynamic";

export default async function AdminCustomersPage({
  searchParams,
}: {
  searchParams: Promise<{ q?: string }>;
}) {
  await requireAdmin();
  const { q } = await searchParams;
  const customers = await listCustomers(q);

  return (
    <>
      <AdminPageHeader
        title="Customers"
        description={`${customers.length} customer account${customers.length === 1 ? "" : "s"}.`}
      />

      <AdminFilters searchPlaceholder="Search by name, email or phone" />

      <div className="mt-5">
        <AdminTable
          head={
            <>
              <Th>Customer</Th>
              <Th>Phone</Th>
              <Th>Orders</Th>
              <Th>Lifetime value</Th>
              <Th>Joined</Th>
              <Th>Status</Th>
            </>
          }
          empty={
            customers.length === 0 ? (
              <p className="px-4 py-10 text-center text-[13px] text-charcoal">
                No customers match that search.
              </p>
            ) : undefined
          }
        >
          {customers.map((customer) => (
            <tr key={customer.id} className="hover:bg-ivory">
              <Td>
                <Link
                  href={`/admin/customers/${customer.id}`}
                  className="font-medium text-espresso underline-offset-2 hover:underline"
                >
                  {customer.name}
                </Link>
                <span className="block text-[12px] text-charcoal-light">{customer.email}</span>
              </Td>
              <Td>{customer.phone ?? "—"}</Td>
              <Td>{customer._count.orders}</Td>
              <Td className="text-espresso">{formatPrice(customer.totalSpend)}</Td>
              <Td>{formatDate(customer.createdAt)}</Td>
              <Td>
                <Badge tone={customer.isActive ? "success" : "danger"}>
                  {customer.isActive ? "Active" : "Deactivated"}
                </Badge>
              </Td>
            </tr>
          ))}
        </AdminTable>
      </div>
    </>
  );
}
