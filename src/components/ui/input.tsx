import * as React from "react";
import { cn } from "@/lib/utils";

const fieldBase =
  "w-full rounded-[2px] border bg-white px-3.5 py-2.5 text-[14px] text-espresso " +
  "placeholder:text-charcoal-light transition-colors duration-200 " +
  "focus:border-espresso focus:outline-none focus:ring-1 focus:ring-espresso " +
  "disabled:cursor-not-allowed disabled:bg-taupe/20 disabled:text-charcoal-light";

export type FieldProps = {
  label?: string;
  hint?: string;
  error?: string;
  required?: boolean;
  id: string;
  children: React.ReactNode;
  className?: string;
};

/** Accessible wrapper providing label, hint and error wiring for any control. */
export function Field({ label, hint, error, required, id, children, className }: FieldProps) {
  return (
    <div className={cn("space-y-1.5", className)}>
      {label && (
        <label htmlFor={id} className="block text-[12px] font-medium tracking-[0.08em] uppercase text-charcoal">
          {label}
          {required && <span className="ml-1 text-rose" aria-hidden>*</span>}
          {required && <span className="sr-only"> (required)</span>}
        </label>
      )}
      {children}
      {hint && !error && (
        <p id={`${id}-hint`} className="text-[12px] text-charcoal-light">{hint}</p>
      )}
      {error && (
        <p id={`${id}-error`} role="alert" className="text-[12px] text-danger">{error}</p>
      )}
    </div>
  );
}

export type InputProps = React.InputHTMLAttributes<HTMLInputElement> & {
  invalid?: boolean;
};

export const Input = React.forwardRef<HTMLInputElement, InputProps>(
  function Input({ className, invalid, ...props }, ref) {
    return (
      <input
        ref={ref}
        className={cn(fieldBase, invalid ? "border-danger" : "border-taupe", className)}
        aria-invalid={invalid || undefined}
        {...props}
      />
    );
  },
);

export type TextareaProps = React.TextareaHTMLAttributes<HTMLTextAreaElement> & {
  invalid?: boolean;
};

export const Textarea = React.forwardRef<HTMLTextAreaElement, TextareaProps>(
  function Textarea({ className, invalid, ...props }, ref) {
    return (
      <textarea
        ref={ref}
        className={cn(fieldBase, "min-h-28 resize-y", invalid ? "border-danger" : "border-taupe", className)}
        aria-invalid={invalid || undefined}
        {...props}
      />
    );
  },
);

export type SelectProps = React.SelectHTMLAttributes<HTMLSelectElement> & {
  invalid?: boolean;
};

export const Select = React.forwardRef<HTMLSelectElement, SelectProps>(
  function Select({ className, invalid, children, ...props }, ref) {
    return (
      <select
        ref={ref}
        className={cn(
          fieldBase,
          "appearance-none bg-[length:14px] bg-[right_0.9rem_center] bg-no-repeat pr-10",
          "bg-[url('data:image/svg+xml;charset=utf-8,%3Csvg%20xmlns%3D%22http%3A%2F%2Fwww.w3.org%2F2000%2Fsvg%22%20viewBox%3D%220%200%2016%2016%22%20fill%3D%22none%22%20stroke%3D%22%235B5551%22%20stroke-width%3D%221.5%22%3E%3Cpath%20d%3D%22M4%206l4%204%204-4%22%2F%3E%3C%2Fsvg%3E')]",
          invalid ? "border-danger" : "border-taupe",
          className,
        )}
        aria-invalid={invalid || undefined}
        {...props}
      >
        {children}
      </select>
    );
  },
);

export type CheckboxProps = React.InputHTMLAttributes<HTMLInputElement> & {
  label: React.ReactNode;
};

export const Checkbox = React.forwardRef<HTMLInputElement, CheckboxProps>(
  function Checkbox({ className, label, id, ...props }, ref) {
    return (
      <label htmlFor={id} className={cn("flex cursor-pointer items-start gap-2.5 text-[13px] text-charcoal", className)}>
        <input
          ref={ref}
          id={id}
          type="checkbox"
          className="mt-0.5 h-4 w-4 shrink-0 cursor-pointer rounded-[2px] border-taupe accent-espresso"
          {...props}
        />
        <span>{label}</span>
      </label>
    );
  },
);
