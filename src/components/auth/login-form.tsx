"use client";

import { useActionState } from "react";
import { loginAction } from "@/app/actions/auth";
import { emptyFormState } from "@/lib/form-state";
import { Button } from "@/components/ui/button";
import { Field, Input } from "@/components/ui/input";
import { Alert } from "@/components/ui/alert";
import { AuthLink } from "@/components/auth/auth-card";

export function LoginForm({ redirectTo }: { redirectTo?: string }) {
  const [state, action, pending] = useActionState(loginAction, emptyFormState);

  return (
    <form action={action} className="space-y-4" noValidate>
      {redirectTo && <input type="hidden" name="redirectTo" value={redirectTo} />}

      {state.message && !state.ok && <Alert tone="danger">{state.message}</Alert>}

      <Field id="email" label="Email" required error={state.errors?.email}>
        <Input
          id="email"
          name="email"
          type="email"
          defaultValue={state.values?.email}
          autoComplete="email"
          required
          invalid={!!state.errors?.email}
          aria-describedby={state.errors?.email ? "email-error" : undefined}
        />
      </Field>

      <Field id="password" label="Password" required error={state.errors?.password}>
        <Input
          id="password"
          name="password"
          type="password"
          autoComplete="current-password"
          required
          invalid={!!state.errors?.password}
          aria-describedby={state.errors?.password ? "password-error" : undefined}
        />
      </Field>

      <div className="flex justify-end">
        <AuthLink href="/forgot-password">Forgot your password?</AuthLink>
      </div>

      <Button type="submit" size="lg" fullWidth loading={pending}>
        Sign in
      </Button>
    </form>
  );
}
