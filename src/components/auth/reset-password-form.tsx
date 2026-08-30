"use client";

import { useActionState } from "react";
import { resetPasswordAction } from "@/app/actions/auth";
import { emptyFormState } from "@/lib/form-state";
import { Button } from "@/components/ui/button";
import { Field, Input } from "@/components/ui/input";
import { Alert } from "@/components/ui/alert";

export function ResetPasswordForm({ token }: { token: string }) {
  const [state, action, pending] = useActionState(resetPasswordAction, emptyFormState);

  return (
    <form action={action} className="space-y-4" noValidate>
      <input type="hidden" name="token" value={token} />

      {state.message && <Alert tone="danger">{state.message}</Alert>}

      <Field
        id="password"
        label="New password"
        hint="At least 8 characters, with an uppercase letter and a number."
        required
        error={state.errors?.password}
      >
        <Input
          id="password"
          name="password"
          type="password"
          autoComplete="new-password"
          required
          invalid={!!state.errors?.password}
        />
      </Field>

      <Field id="confirmPassword" label="Confirm new password" required error={state.errors?.confirmPassword}>
        <Input
          id="confirmPassword"
          name="confirmPassword"
          type="password"
          autoComplete="new-password"
          required
          invalid={!!state.errors?.confirmPassword}
        />
      </Field>

      <Button type="submit" size="lg" fullWidth loading={pending}>
        Set new password
      </Button>
    </form>
  );
}
