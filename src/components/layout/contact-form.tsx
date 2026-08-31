"use client";

import { useActionState } from "react";
import { contactAction } from "@/app/actions/site";
import { emptyFormState } from "@/lib/form-state";
import { Button } from "@/components/ui/button";
import { Field, Input, Textarea } from "@/components/ui/input";
import { Alert } from "@/components/ui/alert";

export function ContactForm() {
  const [state, action, pending] = useActionState(contactAction, emptyFormState);

  if (state.ok) {
    return <Alert tone="success" title="Message sent">{state.message}</Alert>;
  }

  const value = (field: string) => state.values?.[field] ?? "";

  return (
    <form action={action} className="space-y-4" noValidate>
      {state.message && <Alert tone="danger">{state.message}</Alert>}

      <div className="grid gap-4 sm:grid-cols-2">
        <Field id="contact-name" label="Your name" required error={state.errors?.name}>
          <Input
            id="contact-name"
            name="name"
            defaultValue={value("name")}
            autoComplete="name"
            required
            invalid={!!state.errors?.name}
          />
        </Field>
        <Field id="contact-email" label="Email" required error={state.errors?.email}>
          <Input
            id="contact-email"
            name="email"
            type="email"
            defaultValue={value("email")}
            autoComplete="email"
            required
            invalid={!!state.errors?.email}
          />
        </Field>
      </div>

      <Field id="contact-phone" label="Phone (optional)" error={state.errors?.phone}>
        <Input
          id="contact-phone"
          name="phone"
          type="tel"
          defaultValue={value("phone")}
          autoComplete="tel"
          placeholder="0300 1234567"
        />
      </Field>

      <Field id="contact-subject" label="Subject" required error={state.errors?.subject}>
        <Input
          id="contact-subject"
          name="subject"
          defaultValue={value("subject")}
          placeholder="Sizing question, order enquiry…"
          required
          invalid={!!state.errors?.subject}
        />
      </Field>

      <Field
        id="contact-message"
        label="Message"
        hint="Include your order number if your question is about an order."
        required
        error={state.errors?.message}
      >
        <Textarea
          id="contact-message"
          name="message"
          defaultValue={value("message")}
          className="min-h-36"
          required
          invalid={!!state.errors?.message}
        />
      </Field>

      <Button type="submit" size="lg" loading={pending}>
        Send message
      </Button>
    </form>
  );
}
