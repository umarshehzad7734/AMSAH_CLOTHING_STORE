"use client";

import * as React from "react";
import Link from "next/link";
import { Check } from "lucide-react";
import { updateVariantStockAction } from "@/app/actions/admin";
import { AdminTable, Td, Th } from "@/components/admin/admin-ui";
import { Input } from "@/components/ui/input";
import { Badge } from "@/components/ui/badge";
import { useToast } from "@/components/ui/toast";
import { LOW_STOCK_THRESHOLD } from "@/server/admin.shared";

export type InventoryRow = {
  id: string;
  size: string;
  color: string;
  sku: string;
  stock: number;
  product: { id: string; name: string; slug: string; sku: string; status: string };
};

/** Inline stock editing — each row saves on blur. */
export function InventoryTable({ rows }: { rows: InventoryRow[] }) {
  return (
    <AdminTable
      head={
        <>
          <Th>Product</Th>
          <Th>Variant</Th>
          <Th>SKU</Th>
          <Th>Status</Th>
          <Th>Stock</Th>
        </>
      }
      empty={
        rows.length === 0 ? (
          <p className="px-4 py-10 text-center text-[13px] text-charcoal">
            Nothing to show for this filter.
          </p>
        ) : undefined
      }
    >
      {rows.map((row) => (
        <InventoryRowItem key={row.id} row={row} />
      ))}
    </AdminTable>
  );
}

function InventoryRowItem({ row }: { row: InventoryRow }) {
  const [stock, setStock] = React.useState(row.stock);
  const [saved, setSaved] = React.useState(false);
  const [pending, startTransition] = React.useTransition();
  const { toast } = useToast();

  const save = () => {
    const value = Math.max(0, Math.trunc(Number(stock) || 0));
    if (value === row.stock) return;

    startTransition(async () => {
      try {
        await updateVariantStockAction(row.id, value);
        setSaved(true);
        window.setTimeout(() => setSaved(false), 2000);
      } catch {
        setStock(row.stock);
        toast({ title: "Could not update stock. Please try again.", tone: "error" });
      }
    });
  };

  return (
    <tr className="hover:bg-ivory">
      <Td>
        <Link
          href={`/admin/products/${row.product.id}`}
          className="font-medium text-espresso underline-offset-2 hover:underline"
        >
          {row.product.name}
        </Link>
        <span className="block text-[12px] text-charcoal-light">{row.product.sku}</span>
      </Td>
      <Td>
        {row.size} · {row.color}
      </Td>
      <Td className="font-mono text-[12px]">{row.sku}</Td>
      <Td>
        {row.stock === 0 ? (
          <Badge tone="danger">Out of stock</Badge>
        ) : row.stock <= LOW_STOCK_THRESHOLD ? (
          <Badge tone="warning">Low</Badge>
        ) : (
          <Badge tone="success">In stock</Badge>
        )}
      </Td>
      <Td>
        <div className="flex items-center gap-2">
          <Input
            type="number"
            min={0}
            value={stock}
            onChange={(event) => setStock(Number(event.target.value))}
            onBlur={save}
            onKeyDown={(event) => {
              if (event.key === "Enter") event.currentTarget.blur();
            }}
            disabled={pending}
            aria-label={`Stock for ${row.product.name}, ${row.size} ${row.color}`}
            className="h-9 w-24"
          />
          {saved && (
            <span className="flex items-center gap-1 text-[12px] text-success">
              <Check aria-hidden className="h-3.5 w-3.5" />
              Saved
            </span>
          )}
        </div>
      </Td>
    </tr>
  );
}
