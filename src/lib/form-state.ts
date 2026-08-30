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
  /**
   * The submitted values, echoed back so the form can repopulate itself.
   * React resets an uncontrolled form once its action resolves, so without
   * this a validation error would wipe everything the customer typed.
   * Passwords are never echoed.
   */
  values?: Record<string, string>;
};

export const emptyFormState: FormState = { ok: false };

/** Field names that must never be echoed back to the browser. */
const SENSITIVE = new Set(["password", "confirmPassword", "currentPassword", "token"]);

/**
 * Collects the submitted form values so a form can repopulate after a failed
 * action, skipping anything sensitive.
 */
export function echoValues(formData: FormData, extraSensitive: string[] = []) {
  const values: Record<string, string> = {};
  for (const [key, value] of formData.entries()) {
    // React adds internal "$ACTION_*" fields to every Server Action submit.
    if (key.startsWith("$")) continue;
    if (SENSITIVE.has(key) || extraSensitive.includes(key)) continue;
    if (typeof value === "string") values[key] = value;
  }
  return values;
}
