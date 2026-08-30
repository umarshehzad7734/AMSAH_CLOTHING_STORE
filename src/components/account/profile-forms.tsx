"use client";

import { useActionState } from "react";
import { changePasswordAction, updateProfileAction } from "@/app/actions/auth";
import { emptyFormState } from "@/lib/form-state";
import { Button } from "@/components/ui/button";
import { Field, Input } from "@/components/ui/input";
import { Alert } from "@/components/ui/alert";
import { Card, CardBody, CardHeader, CardTitle } from "@/components/ui/card";

export function ProfileForm({ name, email, phone }: { name: string; email: string; phone: string | null }) {
  const [state, action, pending] = useActionState(updateProfileAction, emptyFormState);

  return (
    <Card>
      <CardHeader>
        <CardTitle>Your details</CardTitle>
      </CardHeader>
      <CardBody>
        <form action={action} className="space-y-4" noValidate>
          {state.message && <Alert tone={state.ok ? "success" : "danger"}>{state.message}</Alert>}

          <Field id="profile-name" label="Full name" required error={state.errors?.name}>
            <Input
              id="profile-name"
              name="name"
              defaultValue={state.values?.name ?? name}
              autoComplete="name"
              required
              invalid={!!state.errors?.name}
            />
          </Field>

          <Field id="profile-email" label="Email" hint="Contact us if you need to change your email.">
            <Input id="profile-email" value={email} readOnly disabled />
          </Field>

          <Field id="profile-phone" label="Phone" error={state.errors?.phone}>
            <Input
              id="profile-phone"
              name="phone"
              type="tel"
              defaultValue={state.values?.phone ?? phone ?? ""}
              autoComplete="tel"
              placeholder="0300 1234567"
              invalid={!!state.errors?.phone}
            />
          </Field>

          <Button type="submit" loading={pending}>
            Save changes
          </Button>
        </form>
      </CardBody>
    </Card>
  );
}

export function PasswordForm() {
  const [state, action, pending] = useActionState(changePasswordAction, emptyFormState);

  return (
    <Card>
      <CardHeader>
        <CardTitle>Password</CardTitle>
      </CardHeader>
      <CardBody>
        <form action={action} className="space-y-4" noValidate>
          {state.message && <Alert tone={state.ok ? "success" : "danger"}>{state.message}</Alert>}

          <Field id="currentPassword" label="Current password" required error={state.errors?.currentPassword}>
            <Input
              id="currentPassword"
              name="currentPassword"
              type="password"
              autoComplete="current-password"
              required
              invalid={!!state.errors?.currentPassword}
            />
          </Field>

          <Field
            id="new-password"
            label="New password"
            hint="At least 8 characters, with an uppercase letter and a number."
            required
            error={state.errors?.password}
          >
            <Input
              id="new-password"
              name="password"
              type="password"
              autoComplete="new-password"
              required
              invalid={!!state.errors?.password}
            />
          </Field>

          <Field id="confirm-new-password" label="Confirm new password" required error={state.errors?.confirmPassword}>
            <Input
              id="confirm-new-password"
              name="confirmPassword"
              type="password"
              autoComplete="new-password"
              required
              invalid={!!state.errors?.confirmPassword}
            />
          </Field>

          <Button type="submit" loading={pending}>
            Change password
          </Button>
        </form>
      </CardBody>
    </Card>
  );
}
