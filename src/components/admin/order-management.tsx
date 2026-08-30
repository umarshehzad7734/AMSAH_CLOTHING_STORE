"use client";

import { useActionState } from "react";
import { updateOrderStatusAction, updatePaymentStatusAction } from "@/app/actions/admin";
import { emptyFormState } from "@/lib/form-state";
import { Button } from "@/components/ui/button";
import { Field, Input, Select, Textarea } from "@/components/ui/input";
import { Alert } from "@/components/ui/alert";
import { Card, CardBody, CardHeader, CardTitle } from "@/components/ui/card";
import { ORDER_STATUS_LABELS, PAYMENT_STATUS_LABELS } from "@/components/account/order-status-badge";
import type { OrderStatus, PaymentStatus } from "@/generated/prisma";

const ORDER_STATUSES = Object.keys(ORDER_STATUS_LABELS) as OrderStatus[];
const PAYMENT_STATUSES = Object.keys(PAYMENT_STATUS_LABELS) as PaymentStatus[];

export function OrderStatusPanel({
  orderId,
  status,
  trackingNumber,
  courier,
}: {
  orderId: string;
  status: OrderStatus;
  trackingNumber: string | null;
  courier: string | null;
}) {
  const [state, action, pending] = useActionState(updateOrderStatusAction, emptyFormState);

  return (
    <Card>
      <CardHeader>
        <CardTitle>Update order status</CardTitle>
      </CardHeader>
      <CardBody>
        <form action={action} className="space-y-4">
          <input type="hidden" name="orderId" value={orderId} />

          {state.message && <Alert tone={state.ok ? "success" : "danger"}>{state.message}</Alert>}

          <Field id="status" label="Status" required error={state.errors?.status}>
            <Select id="status" name="status" defaultValue={status}>
              {ORDER_STATUSES.map((option) => (
                <option key={option} value={option}>
                  {ORDER_STATUS_LABELS[option]}
                </option>
              ))}
            </Select>
          </Field>

          <div className="grid gap-4 sm:grid-cols-2">
            <Field id="trackingNumber" label="Tracking number">
              <Input id="trackingNumber" name="trackingNumber" defaultValue={trackingNumber ?? ""} />
            </Field>
            <Field id="courier" label="Courier">
              <Input id="courier" name="courier" defaultValue={courier ?? ""} placeholder="e.g. TCS, Leopards" />
            </Field>
          </div>

          <Field id="note" label="Note" hint="Added to the order history. The customer can see it.">
            <Textarea id="note" name="note" maxLength={400} className="min-h-20" />
          </Field>

          <Alert tone="warning">
            Cancelling an order returns its items to stock automatically.
          </Alert>

          <Button type="submit" loading={pending}>
            Save status
          </Button>
        </form>
      </CardBody>
    </Card>
  );
}

export function PaymentStatusPanel({
  orderId,
  status,
  reference,
}: {
  orderId: string;
  status: PaymentStatus;
  reference: string | null;
}) {
  const [state, action, pending] = useActionState(updatePaymentStatusAction, emptyFormState);

  return (
    <Card>
      <CardHeader>
        <CardTitle>Update payment</CardTitle>
      </CardHeader>
      <CardBody>
        <form action={action} className="space-y-4">
          <input type="hidden" name="orderId" value={orderId} />

          {state.message && <Alert tone={state.ok ? "success" : "danger"}>{state.message}</Alert>}

          <Field id="paymentStatus" label="Payment status" required>
            <Select id="paymentStatus" name="status" defaultValue={status}>
              {PAYMENT_STATUSES.map((option) => (
                <option key={option} value={option}>
                  {PAYMENT_STATUS_LABELS[option]}
                </option>
              ))}
            </Select>
          </Field>

          <Field
            id="reference"
            label="Reference"
            hint="Bank transfer reference, or the gateway transaction id."
          >
            <Input id="reference" name="reference" defaultValue={reference ?? ""} />
          </Field>

          <Button type="submit" loading={pending}>
            Save payment
          </Button>
        </form>
      </CardBody>
    </Card>
  );
}
