"use client";

import { type FormEvent, type ReactNode, useEffect, useRef, useState, useTransition } from "react";
import { useDictionary } from "#dictionary";
import { Plate } from "@/components/ui/plate";
import { format } from "@/lib/format";
import type { FieldErrors, SaveResult } from "@/lib/validation/form";

const without = (errors: FieldErrors, name: string): FieldErrors =>
  Object.fromEntries(Object.entries(errors).filter(([field]) => field !== name));

// Estado de un formulario largo: lo escrito, sus errores y si hay cambios sin guardar.
export function useDraft<Draft extends object>(initial: Draft, related: Record<string, string[]> = {}) {
  const [draft, setDraft] = useState(initial);
  const [errors, setErrors] = useState<FieldErrors>({});
  function update<Name extends keyof Draft & string>(name: Name, change: (value: Draft[Name]) => Draft[Name]) {
    setDraft((previous) => ({ ...previous, [name]: change(previous[name]) }));
    // Corregir un campo también retira los errores que dependían de él.
    setErrors((previous) => [name, ...(related[name] ?? [])].reduce(without, previous));
  }
  return {
    draft,
    errors,
    setErrors,
    update,
    set: <Name extends keyof Draft & string>(name: Name, value: Draft[Name]) => update(name, () => value),
    isDirty: draft !== initial,
  };
}

type StepFormProps<StepId extends string> = {
  steps: readonly { id: StepId; label: string; fields: readonly string[] }[];
  // Al crear se avanza paso a paso; al editar se puede guardar desde cualquiera.
  isNew: boolean;
  isDirty: boolean;
  errors: FieldErrors;
  setErrors: (update: (previous: FieldErrors) => FieldErrors) => void;
  validate: () => FieldErrors;
  save: () => Promise<SaveResult | undefined>;
  publishLabel: string;
  tone?: "play" | "lab";
  children: (step: StepId) => ReactNode;
};

export function StepForm<StepId extends string>({
  steps,
  isNew,
  isDirty,
  errors,
  setErrors,
  validate,
  save,
  publishLabel,
  tone = "play",
  children,
}: StepFormProps<StepId>) {
  const { submit, errors: messages } = useDictionary();
  const [step, setStep] = useState(0);
  const [message, setMessage] = useState<string | null>(null);
  const [saving, startSaving] = useTransition();
  const [attempt, setAttempt] = useState(0);
  const formRef = useRef<HTMLFormElement>(null);
  const headingRef = useRef<HTMLHeadingElement>(null);
  const isLast = step === steps.length - 1;
  const current = steps[step];

  // Al fallar la validación, el foco va al primer campo con problemas.
  useEffect(() => {
    if (attempt === 0) return;
    const invalid = formRef.current?.querySelector<HTMLElement>("[aria-invalid=true]");
    const target = invalid?.matches("fieldset") ? invalid.querySelector<HTMLElement>("input") : invalid;
    target?.focus();
  }, [attempt]);

  // Avisa antes de cerrar la pestaña con cambios sin guardar.
  const mustWarn = isDirty && !saving;
  useEffect(() => {
    if (!mustWarn) return;
    const warn = (event: BeforeUnloadEvent) => event.preventDefault();
    window.addEventListener("beforeunload", warn);
    return () => window.removeEventListener("beforeunload", warn);
  }, [mustWarn]);

  if (!current) return null;

  function showErrors(found: FieldErrors) {
    setErrors(() => found);
    setMessage(submit.fixErrors);
    const first = steps.findIndex(({ fields }) => fields.some((field) => field in found));
    if (first >= 0) setStep(first);
    setAttempt((count) => count + 1);
  }

  function goTo(target: number) {
    setStep(target);
    setMessage(null);
    requestAnimationFrame(() => {
      headingRef.current?.focus();
      headingRef.current?.scrollIntoView({ block: "start" });
    });
  }

  function onSubmit(event: FormEvent) {
    event.preventDefault();
    const found = validate();
    if (!isLast && isNew) {
      const own = Object.fromEntries(Object.entries(found).filter(([field]) => current?.fields.includes(field)));
      if (Object.keys(own).length === 0) return goTo(step + 1);
      setErrors((previous) => ({ ...previous, ...own }));
      setAttempt((count) => count + 1);
      return;
    }
    if (Object.keys(found).length > 0) return showErrors(found);

    setMessage(null);
    startSaving(async () => {
      try {
        // Si todo va bien, la acción redirige y no devuelve nada.
        const response = await save();
        if (response?.fieldErrors) showErrors(response.fieldErrors);
        else if (response?.message) setMessage(response.message);
      } catch (error) {
        // Las redirecciones de Next.js viajan como una excepción.
        if (error instanceof Error && "digest" in error && String(error.digest).startsWith("NEXT_REDIRECT"))
          throw error;
        setMessage(messages.saveFailed);
      }
    });
  }

  const saveLabel = isNew ? publishLabel : submit.save;
  return (
    <form ref={formRef} onSubmit={onSubmit} noValidate className="min-w-0">
      <ol className="mb-8 flex flex-wrap gap-2">
        {steps.map(({ id, label, fields }, index) => {
          const hasErrors = fields.some((field) => field in errors);
          return (
            <li key={id}>
              <button
                type="button"
                aria-current={index === step ? "step" : undefined}
                onClick={() => goTo(index)}
                className={`key text-sm ${hasErrors ? "text-alert" : ""}`}
              >
                <span aria-hidden className={`led ${hasErrors ? "led-busy" : ""}`} />
                {label}
                {hasErrors && <span className="sr-only"> ({submit.stepError})</span>}
              </button>
            </li>
          );
        })}
      </ol>
      <Plate className="p-6 sm:p-8">
        <h2 ref={headingRef} tabIndex={-1} className="scroll-mt-6 text-3xl outline-none">
          {current.label}
          <span className="sr-only"> ({format(submit.stepOf, { step: step + 1, total: steps.length })})</span>
        </h2>
        <div className="mt-6 grid gap-7">{children(current.id)}</div>
        <div role="alert" className="mt-8">
          {message && <p className="notice notice-alert">{message}</p>}
        </div>
        <div className="mt-6 flex flex-wrap gap-3">
          {step > 0 && (
            <button type="button" onClick={() => goTo(step - 1)} className="btn">
              {submit.previous}
            </button>
          )}
          {!isNew && !isLast && (
            <button type="button" onClick={() => goTo(step + 1)} className="btn">
              {submit.next}
            </button>
          )}
          <button type="submit" disabled={saving} className={`btn ${tone === "lab" ? "btn-lab" : "btn-play"}`}>
            {saving ? submit.saving : isNew && !isLast ? submit.next : saveLabel}
          </button>
        </div>
      </Plate>
    </form>
  );
}
