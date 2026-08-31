"use client";

import { useActionState } from "react";
import { trackOrderAction, type TrackState } from "@/app/actions/track";
import { Button } from "@/components/ui/button";
import { Field, Input } from "@/components/ui/input";
import { Alert } from "@/components/ui/alert";
import { OrderDetail } from "@/components/account/order-detail";

const initial: TrackState = { ok: false };

export function TrackOrderForm({ defaultOrderNumber = "" }: { defaultOrderNumber?: string }) {
  const [state, action, pending] = useActionState(trackOrderAction, initial);

  return (
    <div className="space-y-8">
      <form action={action} className="space-y-4" noValidate>
        {state.message && !state.ok && <Alert tone="danger">{state.message}</Alert>}

        <div className="grid gap-4 sm:grid-cols-2">
          <Field
            id="orderNumber"
            label="Order number"
            hint="Looks like AMS-XXXXXXXX"
            required
            error={state.errors?.orderNumber}
          >
            <Input
              id="orderNumber"
              name="orderNumber"
              defaultValue={state.values?.orderNumber ?? defaultOrderNumber}
              placeholder="AMS-XXXXXXXX"
              required
              invalid={!!state.errors?.orderNumber}
            />
          </Field>

          <Field
            id="email"
            label="Email"
            hint="The email you used at checkout."
            required
            error={state.errors?.email}
          >
            <Input
              id="email"
              name="email"
              type="email"
              defaultValue={state.values?.email}
              autoComplete="email"
              required
              invalid={!!state.errors?.email}
            />
          </Field>
        </div>

        <Button type="submit" size="lg" loading={pending}>
          Track order
        </Button>
      </form>

      {state.ok && state.order && (
        <div className="border-t border-taupe pt-8">
          <OrderDetail order={state.order} canCancel={state.canCancel ?? false} />
        </div>
      )}
    </div>
  );
}
