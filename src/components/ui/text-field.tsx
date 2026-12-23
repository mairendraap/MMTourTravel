import type { ComponentProps } from "react";
import { cn } from "@/lib/cn";

const control =
  "w-full rounded-lg border border-field bg-white px-4 text-base text-ink placeholder:text-slate aria-invalid:border-danger";

export function FieldError({ id, children }: { id?: string; children: string }) {
  return (
    <p id={id} role="alert" className="mt-1.5 font-medium text-danger">
      {children}
    </p>
  );
}

interface FieldProps {
  id: string;
  label: string;
  error?: string | false;
  className?: string;
}

function Field({ id, label, error, className, children }: FieldProps & { children: React.ReactNode }) {
  return (
    <div className={className}>
      <label htmlFor={id} className="mb-1.5 block font-semibold">
        {label}
      </label>
      {children}
      {error && <FieldError id={`${id}-error`}>{error}</FieldError>}
    </div>
  );
}

export function TextField({ id, label, error, className, ...props }: FieldProps & ComponentProps<"input">) {
  return (
    <Field id={id} label={label} error={error} className={className}>
      <input
        id={id}
        aria-invalid={Boolean(error)}
        aria-describedby={error ? `${id}-error` : undefined}
        className={cn(control, "h-13")}
        {...props}
      />
    </Field>
  );
}

export function TextArea({ id, label, error, className, ...props }: FieldProps & ComponentProps<"textarea">) {
  return (
    <Field id={id} label={label} error={error} className={className}>
      <textarea id={id} className={cn(control, "block h-27 resize-y py-3 leading-normal")} {...props} />
    </Field>
  );
}
