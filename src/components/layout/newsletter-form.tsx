"use client";

import { useActionState } from "react";
import { Check } from "lucide-react";
import { subscribeAction } from "@/app/actions/site";
import { emptyFormState } from "@/app/actions/auth";

export function NewsletterForm() {
  const [state, action, pending] = useActionState(subscribeAction, emptyFormState);

  if (state.ok) {
    return (
      <p className="flex items-center gap-2 text-[14px] text-ivory">
        <Check aria-hidden className="h-4 w-4" />
        {state.message}
      </p>
    );
  }

  return (
    <form action={action} className="w-full">
      <label htmlFor="newsletter-email" className="sr-only">
        Email address
      </label>
      <div className="flex flex-col gap-2 sm:flex-row">
        <input
          id="newsletter-email"
          name="email"
          type="email"
          required
          autoComplete="email"
          placeholder="your@email.com"
          aria-describedby={state.errors?.email ? "newsletter-error" : undefined}
          className="w-full border border-ivory/25 bg-transparent px-4 py-3 text-[14px] text-ivory placeholder:text-ivory/40 focus:border-ivory focus:outline-none"
        />
        <button
          type="submit"
          disabled={pending}
          className="shrink-0 border border-ivory bg-ivory px-7 py-3 text-[12px] font-medium uppercase tracking-[0.14em] text-espresso transition-colors hover:bg-transparent hover:text-ivory disabled:opacity-50"
        >
          {pending ? "Signing up…" : "Sign up"}
        </button>
      </div>
      {(state.errors?.email || state.message) && (
        <p id="newsletter-error" role="alert" className="mt-2 text-[12px] text-rose-soft">
          {state.errors?.email ?? state.message}
        </p>
      )}
      <p className="mt-2 text-[11px] text-ivory/45">
        We will only use your email for AMSAH updates. Unsubscribe any time.
      </p>
    </form>
  );
}
