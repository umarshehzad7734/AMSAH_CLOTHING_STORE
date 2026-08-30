"use client";

import * as React from "react";
import { useActionState } from "react";
import { saveAddressAction } from "@/app/actions/address";
import { emptyFormState } from "@/lib/form-state";
import { Button } from "@/components/ui/button";
import { Checkbox, Field, Input, Select } from "@/components/ui/input";
import { Alert } from "@/components/ui/alert";
import { PROVINCES } from "@/lib/validation";

export type AddressValues = {
  id?: string;
  label?: string;
  fullName?: string;
  phone?: string;
  line1?: string;
  line2?: string | null;
  city?: string;
  province?: string;
  postalCode?: string | null;
  isDefault?: boolean;
};

export function AddressForm({
  address,
  onSaved,
  submitLabel = "Save address",
}: {
  address?: AddressValues;
  onSaved?: () => void;
  submitLabel?: string;
}) {
  const [state, action, pending] = useActionState(saveAddressAction, emptyFormState);
  const savedRef = React.useRef(false);

  // After a failed submit React clears the form, so fall back to the values
  // the action echoed back rather than losing what was typed.
  const value = (field: string, fallback?: string | null) =>
    state.values?.[field] ?? fallback ?? "";

  React.useEffect(() => {
    if (state.ok && !savedRef.current) {
      savedRef.current = true;
      onSaved?.();
    }
  }, [state.ok, onSaved]);

  return (
    <form action={action} className="space-y-4" noValidate>
      {address?.id && <input type="hidden" name="addressId" value={address.id} />}

      {state.message && <Alert tone={state.ok ? "success" : "danger"}>{state.message}</Alert>}

      <div className="grid gap-4 sm:grid-cols-2">
        <Field id="fullName" label="Full name" required error={state.errors?.fullName}>
          <Input
            id="fullName"
            name="fullName"
            defaultValue={value("fullName", address?.fullName)}
            autoComplete="name"
            required
            invalid={!!state.errors?.fullName}
          />
        </Field>

        <Field id="phone" label="Phone" required error={state.errors?.phone}>
          <Input
            id="phone"
            name="phone"
            type="tel"
            defaultValue={value("phone", address?.phone)}
            autoComplete="tel"
            placeholder="0300 1234567"
            required
            invalid={!!state.errors?.phone}
          />
        </Field>
      </div>

      <Field id="line1" label="Address" required error={state.errors?.line1}>
        <Input
          id="line1"
          name="line1"
          defaultValue={value("line1", address?.line1)}
          autoComplete="address-line1"
          placeholder="House / flat number, street"
          required
          invalid={!!state.errors?.line1}
        />
      </Field>

      <Field id="line2" label="Area (optional)" error={state.errors?.line2}>
        <Input
          id="line2"
          name="line2"
          defaultValue={value("line2", address?.line2)}
          autoComplete="address-line2"
          placeholder="Block, sector, landmark"
        />
      </Field>

      <div className="grid gap-4 sm:grid-cols-3">
        <Field id="city" label="City" required error={state.errors?.city}>
          <Input
            id="city"
            name="city"
            defaultValue={value("city", address?.city)}
            autoComplete="address-level2"
            required
            invalid={!!state.errors?.city}
          />
        </Field>

        <Field id="province" label="Province" required error={state.errors?.province}>
          <Select
            id="province"
            name="province"
            defaultValue={value("province", address?.province)}
            required
            invalid={!!state.errors?.province}
          >
            <option value="" disabled>
              Select…
            </option>
            {PROVINCES.map((province) => (
              <option key={province} value={province}>
                {province}
              </option>
            ))}
          </Select>
        </Field>

        <Field id="postalCode" label="Postal code" error={state.errors?.postalCode}>
          <Input
            id="postalCode"
            name="postalCode"
            defaultValue={value("postalCode", address?.postalCode)}
            autoComplete="postal-code"
          />
        </Field>
      </div>

      <Field id="label" label="Label" hint="Home, Office, and so on.">
        <Input id="label" name="label" defaultValue={state.values?.label ?? address?.label ?? "Home"} maxLength={30} />
      </Field>

      <Checkbox
        id="isDefault"
        name="isDefault"
        defaultChecked={address?.isDefault}
        label="Use this as my default delivery address"
      />

      <Button type="submit" loading={pending}>
        {submitLabel}
      </Button>
    </form>
  );
}
