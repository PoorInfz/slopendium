"use client";

import { useState, useTransition } from "react";
import { useDictionary } from "#dictionary";
import { TextArea } from "@/components/submit/fields";
import type { ActionResult } from "@/server/action-kit";

type MessageFormProps = {
  label: string;
  hint?: string;
  initial?: string;
  submitLabel: string;
  rows?: number;
  onSubmit: (body: string) => Promise<ActionResult>;
  onDone?: () => void;
  onCancel?: () => void;
};

export function MessageForm({
  label,
  hint,
  initial = "",
  submitLabel,
  rows = 4,
  onSubmit,
  onDone,
  onCancel,
}: MessageFormProps) {
  const { community, errors } = useDictionary();
  const [body, setBody] = useState(initial);
  const [problem, setProblem] = useState<string | null>(null);
  const [pending, startTransition] = useTransition();
  return (
    <form
      className="grid gap-4"
      onSubmit={(event) => {
        event.preventDefault();
        startTransition(async () => {
          setProblem(null);
          const result = await onSubmit(body).catch((): ActionResult => ({ ok: false, message: errors.saveFailed }));
          if (!result.ok) return setProblem(result.message);
          setBody("");
          onDone?.();
        });
      }}
    >
      <TextArea
        label={label}
        rows={rows}
        value={body}
        maxLength={5000}
        onChange={setBody}
        hint={hint ? `${hint} ${community.markdown}` : community.markdown}
      />
      <div role="alert">{problem && <p className="notice notice-alert">{problem}</p>}</div>
      <div className="flex flex-wrap gap-3">
        <button type="submit" disabled={pending} className="btn btn-crew">
          {pending ? community.sending : submitLabel}
        </button>
        {onCancel && (
          <button type="button" onClick={onCancel} className="btn">
            {community.cancel}
          </button>
        )}
      </div>
    </form>
  );
}

type ComposerProps<Category extends string> = {
  title: string;
  hint: string;
  categories: { value: Category; label: string }[];
  action: (category: Category, body: string) => Promise<ActionResult>;
};

export function Composer<Category extends string>({ title, hint, categories, action }: ComposerProps<Category>) {
  const { thread, community } = useDictionary();
  const [category, setCategory] = useState(categories[0]?.value);
  if (category === undefined) return null;
  return (
    <div className="grid gap-5">
      <h3 className="font-display text-2xl font-bold">{title}</h3>
      <fieldset>
        <legend className="mb-2 font-semibold">{thread.category}</legend>
        <div className="flex flex-wrap gap-2">
          {categories.map(({ value, label }) => (
            <label key={value} className="key">
              <input
                type="radio"
                name="categoria"
                checked={category === value}
                onChange={() => setCategory(value)}
                className="sr-only"
              />
              <span aria-hidden className="led" />
              {label}
            </label>
          ))}
        </div>
      </fieldset>
      <MessageForm
        label={thread.body}
        hint={hint}
        submitLabel={community.send}
        onSubmit={(body) => action(category, body)}
      />
    </div>
  );
}
