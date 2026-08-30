/**
 * Shared shape returned by every form Server Action.
 *
 * It lives outside the "use server" modules because those files may only
 * export async functions — a plain constant there breaks the module at
 * runtime for any Client Component that imports it.
 */
export type FormState = {
  ok: boolean;
  /** A message for the form as a whole (success or failure). */
  message?: string;
  /** Field-level messages keyed by input name. */
  errors?: Record<string, string>;
  /** Extra values an action hands back to the UI. */
  data?: Record<string, string>;
};

export const emptyFormState: FormState = { ok: false };
