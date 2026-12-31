"use client";

import { type FormEvent, type ReactNode, useActionState, useEffect, useRef, useState } from "react";
import type { z } from "zod";
import type { FormState } from "@/lib/validation/auth";
import { type FieldErrors, toFieldErrors } from "@/lib/validation/form";

type AuthFormProps = {
  schema: z.ZodType;
  action: (previous: FormState, data: FormData) => Promise<FormState>;
  next: string;
  submitLabel: string;
  pendingLabel: string;
  submitClassName?: string;
  children: (form: { errors: FieldErrors; values: Record<string, string> }) => ReactNode;
};

// Valida en el navegador con el mismo esquema que usa el servidor. Sin
// JavaScript el formulario también funciona: valida solo el servidor.
export function AuthForm({
  schema,
  action,
  next,
  submitLabel,
  pendingLabel,
  submitClassName = "btn btn-play",
  children,
}: AuthFormProps) {
  const [state, formAction, pending] = useActionState(action, {});
  const [clientErrors, setClientErrors] = useState<FieldErrors | null>(null);
  const formRef = useRef<HTMLFormElement>(null);
  const errors = clientErrors ?? state.fieldErrors ?? {};

  useEffect(() => {
    formRef.current?.querySelector<HTMLInputElement>("[aria-invalid]")?.focus();
  }, [clientErrors, state]);

  function validate(event: FormEvent<HTMLFormElement>) {
    const result = schema.safeParse(Object.fromEntries(new FormData(event.currentTarget)));
    if (result.success) {
      setClientErrors(null);
      return;
    }
    event.preventDefault();
    setClientErrors(toFieldErrors(result.error));
  }

  return (
    <form ref={formRef} action={formAction} onSubmit={validate} noValidate className="grid gap-5">
      <input type="hidden" name="next" value={next} />
      <div role="alert">{state.message && !clientErrors && <p className="notice notice-alert">{state.message}</p>}</div>
      {children({ errors, values: state.values ?? {} })}
      <button type="submit" disabled={pending} className={submitClassName}>
        {pending ? pendingLabel : submitLabel}
      </button>
    </form>
  );
}
