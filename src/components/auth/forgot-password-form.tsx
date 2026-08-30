"use client";

import { useActionState } from "react";
import Link from "next/link";
import { forgotPasswordAction } from "@/app/actions/auth";
import { emptyFormState } from "@/lib/form-state";
import { Button } from "@/components/ui/button";
import { Field, Input } from "@/components/ui/input";
import { Alert } from "@/components/ui/alert";

export function ForgotPasswordForm() {
  const [state, action, pending] = useActionState(forgotPasswordAction, emptyFormState);

  if (state.ok) {
    return (
      <div className="space-y-4">
        <Alert tone="success">{state.message}</Alert>

        {/* No email provider is connected yet, so the link is shown here. */}
        {state.data?.resetPath && (
          <Alert tone="warning" title="Email delivery is not configured yet">
            <p>
              Nothing has been emailed, because no email service is connected. Use the link below to
              set a new password. Once an email provider is configured this link will be sent to the
              customer instead.
            </p>
            <Link
              href={state.data.resetPath}
              className="mt-2 inline-block break-all font-medium text-espresso underline underline-offset-2"
            >
              {state.data.resetPath}
            </Link>
          </Alert>
        )}
      </div>
    );
  }

  return (
    <form action={action} className="space-y-4" noValidate>
      {state.message && <Alert tone="danger">{state.message}</Alert>}

      <Field id="email" label="Email" required error={state.errors?.email}>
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

      <Button type="submit" size="lg" fullWidth loading={pending}>
        Send reset link
      </Button>
    </form>
  );
}
