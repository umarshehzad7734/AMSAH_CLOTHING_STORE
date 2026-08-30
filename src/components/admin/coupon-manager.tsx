"use client";

import * as React from "react";
import { useActionState } from "react";
import { useRouter } from "next/navigation";
import { Pencil, Plus, Trash2 } from "lucide-react";
import { deleteCouponAction, saveCouponAction } from "@/app/actions/admin";
import { emptyFormState } from "@/lib/form-state";
import { Button } from "@/components/ui/button";
import { Checkbox, Field, Input, Select } from "@/components/ui/input";
import { Alert } from "@/components/ui/alert";
import { Badge } from "@/components/ui/badge";
import { Modal } from "@/components/ui/modal";
import { AdminTable, Td, Th } from "@/components/admin/admin-ui";
import { useToast } from "@/components/ui/toast";
import { formatDate, formatPrice } from "@/lib/client-utils";

export type CouponRow = {
  id: string;
  code: string;
  description: string | null;
  type: "PERCENTAGE" | "FIXED";
  value: number;
  minOrder: number;
  maxDiscount: number | null;
  usageLimit: number | null;
  usageCount: number;
  startsAt: Date | null;
  expiresAt: Date | null;
  isActive: boolean;
  _count: { orders: number };
};

const toDateInput = (date: Date | null) => (date ? new Date(date).toISOString().slice(0, 10) : "");

export function CouponManager({ coupons }: { coupons: CouponRow[] }) {
  const [editing, setEditing] = React.useState<CouponRow | null>(null);
  const [creating, setCreating] = React.useState(false);
  const [confirmDelete, setConfirmDelete] = React.useState<CouponRow | null>(null);
  const [pending, startTransition] = React.useTransition();
  const router = useRouter();
  const { toast } = useToast();

  const close = () => {
    setEditing(null);
    setCreating(false);
    router.refresh();
  };

  const remove = (coupon: CouponRow) => {
    startTransition(async () => {
      const result = await deleteCouponAction(coupon.id);
      toast({ title: result.message, tone: result.ok ? "success" : "error" });
      setConfirmDelete(null);
      router.refresh();
    });
  };

  const isExpired = (coupon: CouponRow) =>
    !!coupon.expiresAt && new Date(coupon.expiresAt) < new Date();

  return (
    <>
      <div className="mb-5 flex justify-end">
        <Button onClick={() => setCreating(true)}>
          <Plus aria-hidden className="h-3.5 w-3.5" />
          Add coupon
        </Button>
      </div>

      <AdminTable
        head={
          <>
            <Th>Code</Th>
            <Th>Discount</Th>
            <Th>Minimum order</Th>
            <Th>Used</Th>
            <Th>Valid until</Th>
            <Th>Status</Th>
            <Th><span className="sr-only">Actions</span></Th>
          </>
        }
        empty={
          coupons.length === 0 ? (
            <p className="px-4 py-10 text-center text-[13px] text-charcoal">No coupons yet.</p>
          ) : undefined
        }
      >
        {coupons.map((coupon) => (
          <tr key={coupon.id} className="hover:bg-ivory">
            <Td>
              <span className="font-mono font-medium text-espresso">{coupon.code}</span>
              {coupon.description && (
                <span className="block text-[12px] text-charcoal-light">{coupon.description}</span>
              )}
            </Td>
            <Td>
              {coupon.type === "PERCENTAGE" ? `${coupon.value}%` : formatPrice(coupon.value)}
              {coupon.maxDiscount !== null && (
                <span className="block text-[12px] text-charcoal-light">
                  max {formatPrice(coupon.maxDiscount)}
                </span>
              )}
            </Td>
            <Td>{coupon.minOrder > 0 ? formatPrice(coupon.minOrder) : "—"}</Td>
            <Td>
              {coupon.usageCount}
              {coupon.usageLimit !== null && ` / ${coupon.usageLimit}`}
            </Td>
            <Td>{coupon.expiresAt ? formatDate(coupon.expiresAt) : "No expiry"}</Td>
            <Td>
              {!coupon.isActive ? (
                <Badge tone="neutral">Inactive</Badge>
              ) : isExpired(coupon) ? (
                <Badge tone="danger">Expired</Badge>
              ) : coupon.usageLimit !== null && coupon.usageCount >= coupon.usageLimit ? (
                <Badge tone="warning">Fully redeemed</Badge>
              ) : (
                <Badge tone="success">Active</Badge>
              )}
            </Td>
            <Td>
              <div className="flex justify-end gap-1">
                <button
                  type="button"
                  onClick={() => setEditing(coupon)}
                  aria-label={`Edit ${coupon.code}`}
                  className="p-1.5 text-charcoal-light hover:text-espresso"
                >
                  <Pencil aria-hidden className="h-3.5 w-3.5" />
                </button>
                <button
                  type="button"
                  onClick={() => setConfirmDelete(coupon)}
                  aria-label={`Delete ${coupon.code}`}
                  className="p-1.5 text-charcoal-light hover:text-danger"
                >
                  <Trash2 aria-hidden className="h-3.5 w-3.5" />
                </button>
              </div>
            </Td>
          </tr>
        ))}
      </AdminTable>

      <Modal open={creating} onClose={close} title="Add coupon" side="center" className="max-w-lg">
        <div className="p-5 sm:p-6">
          <CouponForm onSaved={close} />
        </div>
      </Modal>

      <Modal open={!!editing} onClose={close} title="Edit coupon" side="center" className="max-w-lg">
        <div className="p-5 sm:p-6">{editing && <CouponForm coupon={editing} onSaved={close} />}</div>
      </Modal>

      <Modal
        open={!!confirmDelete}
        onClose={() => setConfirmDelete(null)}
        title="Delete coupon"
        side="center"
        className="max-w-sm"
      >
        <div className="p-5">
          <p className="text-[14px] text-charcoal">
            Delete “{confirmDelete?.code}”? If it has been used on an order it will be deactivated
            instead, so order history keeps its record.
          </p>
          <div className="mt-5 flex gap-2.5">
            <Button variant="danger" loading={pending} onClick={() => confirmDelete && remove(confirmDelete)}>
              Delete
            </Button>
            <Button variant="outline" onClick={() => setConfirmDelete(null)}>
              Cancel
            </Button>
          </div>
        </div>
      </Modal>
    </>
  );
}

function CouponForm({ coupon, onSaved }: { coupon?: CouponRow; onSaved: () => void }) {
  const [state, action, pending] = useActionState(saveCouponAction, emptyFormState);
  const [type, setType] = React.useState(coupon?.type ?? "PERCENTAGE");
  const [isActive, setIsActive] = React.useState(coupon ? coupon.isActive : true);
  const savedRef = React.useRef(false);

  React.useEffect(() => {
    if (state.ok && !savedRef.current) {
      savedRef.current = true;
      onSaved();
    }
  }, [state.ok, onSaved]);

  const value = (field: string, fallback?: string | number | null) =>
    state.values?.[field] ?? (fallback === null || fallback === undefined ? "" : String(fallback));

  return (
    <form action={action} className="space-y-4" noValidate>
      {coupon && <input type="hidden" name="couponId" value={coupon.id} />}
      {state.message && !state.ok && <Alert tone="danger">{state.message}</Alert>}

      <Field id="code" label="Code" required error={state.errors?.code}>
        <Input
          id="code"
          name="code"
          defaultValue={value("code", coupon?.code)}
          placeholder="WELCOME10"
          required
          invalid={!!state.errors?.code}
          className="font-mono uppercase"
        />
      </Field>

      <Field id="coupon-description" label="Description" hint="Shown in the admin list only.">
        <Input
          id="coupon-description"
          name="description"
          defaultValue={value("description", coupon?.description)}
        />
      </Field>

      <div className="grid gap-4 sm:grid-cols-2">
        <Field id="type" label="Discount type" required>
          <Select
            id="type"
            name="type"
            value={type}
            onChange={(event) => setType(event.target.value as "PERCENTAGE" | "FIXED")}
          >
            <option value="PERCENTAGE">Percentage off</option>
            <option value="FIXED">Fixed amount off</option>
          </Select>
        </Field>

        <Field
          id="value"
          label={type === "PERCENTAGE" ? "Percent off" : "Amount off (PKR)"}
          required
          error={state.errors?.value}
        >
          <Input
            id="value"
            name="value"
            type="number"
            min={1}
            max={type === "PERCENTAGE" ? 100 : undefined}
            defaultValue={value("value", coupon?.value)}
            required
            invalid={!!state.errors?.value}
          />
        </Field>
      </div>

      <div className="grid gap-4 sm:grid-cols-2">
        <Field id="minOrder" label="Minimum order (PKR)" hint="0 for no minimum.">
          <Input
            id="minOrder"
            name="minOrder"
            type="number"
            min={0}
            defaultValue={value("minOrder", coupon?.minOrder ?? 0)}
          />
        </Field>

        <Field
          id="maxDiscount"
          label="Maximum discount (PKR)"
          hint="Caps a percentage discount. Blank for uncapped."
        >
          <Input
            id="maxDiscount"
            name="maxDiscount"
            type="number"
            min={0}
            defaultValue={value("maxDiscount", coupon?.maxDiscount)}
          />
        </Field>
      </div>

      <Field id="usageLimit" label="Usage limit" hint="Total redemptions allowed. Blank for unlimited.">
        <Input
          id="usageLimit"
          name="usageLimit"
          type="number"
          min={0}
          defaultValue={value("usageLimit", coupon?.usageLimit)}
        />
      </Field>

      <div className="grid gap-4 sm:grid-cols-2">
        <Field id="startsAt" label="Starts" hint="Blank to start immediately.">
          <Input
            id="startsAt"
            name="startsAt"
            type="date"
            defaultValue={state.values?.startsAt ?? toDateInput(coupon?.startsAt ?? null)}
          />
        </Field>
        <Field id="expiresAt" label="Expires" hint="Blank for no expiry.">
          <Input
            id="expiresAt"
            name="expiresAt"
            type="date"
            defaultValue={state.values?.expiresAt ?? toDateInput(coupon?.expiresAt ?? null)}
          />
        </Field>
      </div>

      <Checkbox
        id="coupon-active"
        name="isActive"
        checked={isActive}
        onChange={(event) => setIsActive(event.target.checked)}
        label="Active — customers can use this code"
      />

      <Button type="submit" loading={pending}>
        {coupon ? "Save changes" : "Create coupon"}
      </Button>
    </form>
  );
}
