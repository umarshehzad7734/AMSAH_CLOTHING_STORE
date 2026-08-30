import type { Metadata } from "next";
import Link from "next/link";
import { requireAdmin } from "@/lib/auth";
import { getInventory } from "@/server/admin";
import { AdminPageHeader } from "@/components/admin/admin-ui";
import { InventoryTable } from "@/components/admin/inventory-table";
import { cn } from "@/lib/utils";

export const metadata: Metadata = { title: "Inventory" };
export const dynamic = "force-dynamic";

const FILTERS = [
  { value: "all", label: "All variants" },
  { value: "low", label: "Low stock" },
  { value: "out", label: "Out of stock" },
] as const;

export default async function AdminInventoryPage({
  searchParams,
}: {
  searchParams: Promise<{ filter?: string }>;
}) {
  await requireAdmin();
  const { filter } = await searchParams;
  const active = filter === "low" || filter === "out" ? filter : "all";

  const rows = await getInventory(active);

  return (
    <>
      <AdminPageHeader
        title="Inventory"
        description="Stock per size and colour. Edit a number and click away to save it."
      />

      <nav aria-label="Inventory filter" className="mb-5 flex flex-wrap gap-2">
        {FILTERS.map((option) => (
          <Link
            key={option.value}
            href={option.value === "all" ? "/admin/inventory" : `/admin/inventory?filter=${option.value}`}
            aria-current={active === option.value ? "page" : undefined}
            className={cn(
              "border px-3.5 py-2 text-[12px] uppercase tracking-[0.1em] transition-colors",
              active === option.value
                ? "border-espresso bg-espresso text-ivory"
                : "border-taupe bg-white text-charcoal hover:border-espresso hover:text-espresso",
            )}
          >
            {option.label}
          </Link>
        ))}
      </nav>

      <InventoryTable rows={rows} />

      {rows.length === 300 && (
        <p className="mt-3 text-[12px] text-charcoal-light">
          Showing the first 300 variants. Narrow the filter to see the rest.
        </p>
      )}
    </>
  );
}
