"use client";

import { useActionState } from "react";
import { registerAction } from "@/app/actions/auth";
import { emptyFormState } from "@/lib/form-state";
import { Button } from "@/components/ui/button";
import { Field, Input } from "@/components/ui/input";
import { Alert } from "@/components/ui/alert";

export function RegisterForm({ redirectTo }: { redirectTo?: string }) {
  const [state, action, pending] = useActionState(registerAction, emptyFormState);

  return (
    <form action={action} className="space-y-4" noValidate>
      {redirectTo && <input type="hidden" name="redirectTo" value={redirectTo} />}

      {state.message && !state.ok && <Alert tone="danger">{state.message}</Alert>}

      <Field id="name" label="Full name" required error={state.errors?.name}>
        <Input
          id="name"
          name="name"
          defaultValue={state.values?.name}
          autoComplete="name"
          required
          invalid={!!state.errors?.name}
        />
      </Field>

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

      <Field
        id="phone"
        label="Phone"
        hint="Optional — helps our courier reach you."
        error={state.errors?.phone}
      >
        <Input
          id="phone"
          name="phone"
          type="tel"
          defaultValue={state.values?.phone}
          autoComplete="tel"
          placeholder="0300 1234567"
          invalid={!!state.errors?.phone}
        />
      </Field>

      <Field
        id="password"
        label="Password"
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

      <Field id="confirmPassword" label="Confirm password" required error={state.errors?.confirmPassword}>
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
        Create account
      </Button>

      <p className="text-[12px] leading-relaxed text-charcoal-light">
        By creating an account you agree to our{" "}
        <a href="/terms" className="underline underline-offset-2">Terms &amp; Conditions</a> and{" "}
        <a href="/privacy-policy" className="underline underline-offset-2">Privacy Policy</a>.
      </p>
    </form>
  );
}
