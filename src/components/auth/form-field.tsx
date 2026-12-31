"use client";

import { useDictionary } from "#dictionary";
import type { ErrorKey } from "@/lib/i18n";

type FormFieldProps = {
  name: string;
  label: string;
  type?: "text" | "email" | "password" | "url";
  autoComplete: string;
  // Con filas, el campo admite varias líneas.
  rows?: number;
  maxLength?: number;
  placeholder?: string;
  hint?: string;
  error?: ErrorKey;
  defaultValue?: string;
};

export function FormField({ name, label, type = "text", rows, hint, error, ...input }: FormFieldProps) {
  const { errors } = useDictionary();
  const describedBy = [hint && `${name}-ayuda`, error && `${name}-error`].filter(Boolean).join(" ");
  const control = {
    id: name,
    name,
    "aria-invalid": error ? (true as const) : undefined,
    "aria-describedby": describedBy || undefined,
    className: "input mt-1.5",
  };
  return (
    <div>
      <label htmlFor={name} className="font-semibold">
        {label}
      </label>
      {rows ? (
        <textarea {...input} {...control} rows={rows} />
      ) : (
        <input {...input} {...control} type={type} autoCapitalize="none" spellCheck={false} />
      )}
      {hint && (
        <p id={`${name}-ayuda`} className="mt-1.5 text-sm text-muted">
          {hint}
        </p>
      )}
      {error && (
        <p id={`${name}-error`} className="mt-1.5 font-semibold text-alert">
          {errors[error]}
        </p>
      )}
    </div>
  );
}
