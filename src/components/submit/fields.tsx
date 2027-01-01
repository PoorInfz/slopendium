"use client";

import { X } from "lucide-react";
import { type ReactNode, useId, useState } from "react";
import { useDictionary } from "#dictionary";
import { format } from "@/lib/format";
import { type ErrorKey } from "@/lib/i18n";

type FieldProps = { label: string; hint?: ReactNode; error?: ErrorKey; optional?: boolean };

type ControlProps = { id: string; "aria-invalid"?: true; "aria-describedby"?: string };

function Label({ label, optional }: Pick<FieldProps, "label" | "optional">) {
  const { submit } = useDictionary();
  return (
    <>
      <span className="font-semibold">{label}</span>
      {optional && <span className="ml-2 text-sm text-muted">{submit.optional}</span>}
    </>
  );
}

function Messages({ id, hint, error }: { id: string } & Pick<FieldProps, "hint" | "error">) {
  const { errors } = useDictionary();
  return (
    <>
      {hint && (
        <p id={`${id}-hint`} className="mt-1.5 text-sm text-muted">
          {hint}
        </p>
      )}
      {error && (
        <p id={`${id}-error`} className="mt-1.5 font-semibold text-alert [overflow-wrap:anywhere]">
          {errors[error]}
        </p>
      )}
    </>
  );
}

const describe = (id: string, hint: ReactNode, error?: ErrorKey) =>
  [hint && `${id}-hint`, error && `${id}-error`].filter(Boolean).join(" ") || undefined;

function Field({ children, ...props }: FieldProps & { children: (control: ControlProps) => ReactNode }) {
  const id = useId();
  return (
    <div>
      <label htmlFor={id} className="mb-1.5 block">
        <Label {...props} />
      </label>
      {children({
        id,
        "aria-invalid": props.error ? true : undefined,
        "aria-describedby": describe(id, props.hint, props.error),
      })}
      <Messages id={id} hint={props.hint} error={props.error} />
    </div>
  );
}

type TextProps = FieldProps & {
  value: string;
  onChange: (value: string) => void;
  type?: "text" | "url";
  placeholder?: string;
  maxLength?: number;
};

export function TextField({ value, onChange, type = "text", placeholder, maxLength, ...field }: TextProps) {
  return (
    <Field {...field}>
      {(control) => (
        <input
          {...control}
          type={type}
          value={value}
          placeholder={placeholder}
          maxLength={maxLength}
          onChange={(event) => onChange(event.target.value)}
          className="input"
        />
      )}
    </Field>
  );
}

export function TextArea({
  value,
  onChange,
  rows,
  mono,
  maxLength,
  ...field
}: TextProps & { rows: number; mono?: boolean }) {
  return (
    <Field {...field}>
      {(control) => (
        <textarea
          {...control}
          value={value}
          rows={rows}
          maxLength={maxLength}
          onChange={(event) => onChange(event.target.value)}
          className={`input ${mono ? "font-mono text-sm!" : ""}`}
        />
      )}
    </Field>
  );
}

type Option<Value extends string> = { value: Value; label: string };

type SelectProps<Value extends string> = FieldProps & {
  value: Value | "";
  onChange: (value: Value | "") => void;
  options: Option<Value>[];
  empty: string;
};

export function SelectField<Value extends string>({ value, onChange, options, empty, ...field }: SelectProps<Value>) {
  return (
    <Field {...field}>
      {(control) => (
        <select
          {...control}
          value={value}
          onChange={(event) => onChange(options.find((option) => option.value === event.target.value)?.value ?? "")}
          className="input"
        >
          <option value="">{empty}</option>
          {options.map((option) => (
            <option key={option.value} value={option.value}>
              {option.label}
            </option>
          ))}
        </select>
      )}
    </Field>
  );
}

type ChoicesProps<Value extends string> = FieldProps & {
  values: Value[];
  onChange: (values: Value[]) => void;
  options: Option<Value>[];
  max?: number;
};

export function Choices<Value extends string>({
  values,
  onChange,
  options,
  max,
  hint,
  error,
  ...label
}: ChoicesProps<Value>) {
  const id = useId();
  return (
    <fieldset aria-describedby={describe(id, hint, error)} aria-invalid={error ? true : undefined}>
      <legend className="mb-1.5">
        <Label {...label} />
      </legend>
      <div className="flex flex-wrap gap-2">
        {options.map((option) => {
          const checked = values.includes(option.value);
          return (
            <label key={option.value} className="key has-disabled:opacity-45">
              <input
                type="checkbox"
                checked={checked}
                disabled={!checked && max !== undefined && values.length >= max}
                onChange={() =>
                  onChange(checked ? values.filter((value) => value !== option.value) : [...values, option.value])
                }
                className="sr-only"
              />
              <span aria-hidden className="led" />
              {option.label}
            </label>
          );
        })}
      </div>
      <Messages id={id} hint={hint} error={error} />
    </fieldset>
  );
}

type CardsProps<Value extends string> = Pick<FieldProps, "label" | "error"> & {
  name: string;
  value: Value | "";
  onChange: (value: Value) => void;
  options: (Option<Value> & { hint?: string })[];
};

// A single answer, with room to explain each one.
export function RadioCards<Value extends string>({ name, label, value, onChange, options, error }: CardsProps<Value>) {
  const id = useId();
  return (
    <fieldset aria-describedby={describe(id, undefined, error)} aria-invalid={error ? true : undefined}>
      <legend className="mb-2 font-semibold">{label}</legend>
      <div className={`grid gap-3 ${options.length > 2 ? "sm:grid-cols-3" : "sm:grid-cols-2"}`}>
        {options.map((option) => (
          <label
            key={option.value}
            className="flex cursor-pointer items-start gap-3 rounded-xl border border-field bg-raised p-4 has-checked:border-ink has-checked:outline-1 has-checked:outline-ink has-focus-visible:outline-3 has-focus-visible:outline-offset-3"
          >
            <input
              type="radio"
              name={name}
              checked={value === option.value}
              onChange={() => onChange(option.value)}
              className="mt-1 size-4 shrink-0 accent-ink"
            />
            <span>
              <span className="block font-semibold">{option.label}</span>
              {option.hint && <span className="mt-0.5 block text-sm text-muted">{option.hint}</span>}
            </span>
          </label>
        ))}
      </div>
      <Messages id={id} error={error} />
    </fieldset>
  );
}

type KeysProps<Value extends string> = Omit<CardsProps<Value>, "options"> & {
  options: (Option<Value> & { icon: ReactNode })[];
};

// A single answer among many short options, each with its icon.
export function RadioKeys<Value extends string>({ name, label, value, onChange, options, error }: KeysProps<Value>) {
  const id = useId();
  return (
    <fieldset aria-describedby={describe(id, undefined, error)} aria-invalid={error ? true : undefined}>
      <legend className="mb-2 font-semibold">{label}</legend>
      <div className="flex flex-wrap gap-2">
        {options.map((option) => (
          <label key={option.value} className="key">
            <input
              type="radio"
              name={name}
              checked={value === option.value}
              onChange={() => onChange(option.value)}
              className="sr-only"
            />
            <span aria-hidden className="led" />
            {option.icon}
            {option.label}
          </label>
        ))}
      </div>
      <Messages id={id} error={error} />
    </fieldset>
  );
}

type ListProps = FieldProps & {
  values: string[];
  onChange: (values: string[]) => void;
  max: number;
  suggestions?: readonly string[];
};

// A list of short texts: added with Enter, a comma or the button (many phone keyboards have
// no handy Enter), and also when leaving the field.
export function ListField({ values, onChange, max, suggestions, ...field }: ListProps) {
  const { fields } = useDictionary().submit;
  const [draft, setDraft] = useState("");
  const listId = useId();

  function add(text: string) {
    const known = new Set(values.map((value) => value.toLowerCase()));
    const added = text
      .split(",")
      .map((value) => value.trim())
      .filter((value) => value && !known.has(value.toLowerCase()));
    if (added.length > 0) onChange([...values, ...added].slice(0, max));
    setDraft("");
  }

  return (
    <Field {...field}>
      {(control) => (
        <>
          <div className="flex gap-2">
            <input
              {...control}
              value={draft}
              list={suggestions && listId}
              disabled={values.length >= max}
              enterKeyHint="done"
              onChange={(event) =>
                event.target.value.includes(",") ? add(event.target.value) : setDraft(event.target.value)
              }
              onKeyDown={(event) => {
                if (event.key !== "Enter" || event.nativeEvent.isComposing) return;
                event.preventDefault();
                add(draft);
              }}
              onBlur={() => add(draft)}
              className="input disabled:opacity-50"
            />
            <button type="button" onClick={() => add(draft)} disabled={values.length >= max} className="btn">
              {fields.add}
            </button>
          </div>
          {suggestions && (
            <datalist id={listId}>
              {suggestions
                .filter((suggestion) => !values.includes(suggestion))
                .map((suggestion) => (
                  <option key={suggestion} value={suggestion} />
                ))}
            </datalist>
          )}
          {values.length > 0 && (
            <ul className="mt-2.5 flex flex-wrap gap-2">
              {values.map((value) => (
                <li key={value}>
                  <button
                    type="button"
                    aria-label={format(fields.removeItem, { item: value })}
                    onClick={() => onChange(values.filter((other) => other !== value))}
                    className="flex min-h-9 items-center gap-1.5 rounded-lg border border-field px-3 text-sm hover:border-ink"
                  >
                    {value}
                    <X aria-hidden size={14} />
                  </button>
                </li>
              ))}
            </ul>
          )}
        </>
      )}
    </Field>
  );
}
