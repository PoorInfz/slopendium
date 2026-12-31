"use client";

import { useId, useState, useTransition } from "react";
import { useDictionary } from "#dictionary";
import { TextArea } from "@/components/submit/fields";
import { format } from "@/lib/format";
import { REVIEW_CRITERIA, type ReviewInput } from "@/lib/validation/community";
import { deleteReviewAction, saveReviewAction } from "@/server/community-actions";
import type { ActionResult } from "@/server/action-kit";

type ScoreInputProps = {
  label: string;
  value: number | null;
  onChange: (value: number | null) => void;
  optional?: boolean;
};

function ScoreInput({ label, value, onChange, optional }: ScoreInputProps) {
  const { reviews } = useDictionary();
  const name = useId();
  return (
    <fieldset className="flex flex-wrap items-center gap-x-4 gap-y-2">
      <legend className="float-left w-44 font-semibold">{label}</legend>
      <div className="flex gap-1.5">
        {[1, 2, 3, 4, 5].map((score) => (
          <label key={score} className="score-pad" data-lit={value !== null && score <= value}>
            <input
              type="radio"
              name={name}
              checked={value === score}
              onChange={() => onChange(score)}
              aria-label={format(reviews.outOf, { score })}
              className="sr-only"
            />
            <span aria-hidden>{score}</span>
          </label>
        ))}
      </div>
      {optional && value !== null && (
        <button
          type="button"
          onClick={() => onChange(null)}
          aria-label={`${reviews.clear}: ${label}`}
          className="link text-sm text-muted"
        >
          {reviews.clear}
        </button>
      )}
    </fieldset>
  );
}

type Draft = Omit<ReviewInput, "scoreOverall"> & { scoreOverall: number | null };
const EMPTY: Draft = {
  scoreOverall: null,
  scoreGameplay: null,
  scoreOriginality: null,
  scoreArtAudio: null,
  scoreDocs: null,
  bodyMd: "",
};

export function ReviewForm({ slug, mine }: { slug: string; mine: ReviewInput | null }) {
  const { reviews, errors, community } = useDictionary();
  const [draft, setDraft] = useState<Draft>(mine ?? EMPTY);
  const [problem, setProblem] = useState<string | null>(null);
  const [pending, startTransition] = useTransition();
  const set = <Name extends keyof Draft>(name: Name, value: Draft[Name]) =>
    setDraft((previous) => ({ ...previous, [name]: value }));

  const run = (action: () => Promise<ActionResult>, onDone?: () => void) =>
    startTransition(async () => {
      setProblem(null);
      const result = await action().catch((): ActionResult => ({ ok: false, message: errors.saveFailed }));
      if (result.ok) onDone?.();
      else setProblem(result.message);
    });

  return (
    <form
      className="grid gap-6"
      onSubmit={(event) => {
        event.preventDefault();
        const { scoreOverall } = draft;
        if (scoreOverall === null) return setProblem(errors.chooseScore);
        run(() => saveReviewAction(slug, { ...draft, scoreOverall }));
      }}
    >
      <h3 className="font-display text-2xl font-bold">{mine ? reviews.mine : reviews.write}</h3>
      <ScoreInput label={reviews.overall} value={draft.scoreOverall} onChange={(value) => set("scoreOverall", value)} />
      <div>
        <p className="mb-3 text-sm text-muted">{reviews.breakdown}</p>
        <div className="grid gap-4">
          {REVIEW_CRITERIA.map((criterion) => (
            <ScoreInput
              key={criterion}
              optional
              label={reviews.criteria[criterion]}
              value={draft[criterion]}
              onChange={(value) => set(criterion, value)}
            />
          ))}
        </div>
      </div>
      <TextArea
        label={reviews.body}
        optional
        rows={4}
        value={draft.bodyMd}
        maxLength={5000}
        onChange={(value) => set("bodyMd", value)}
        hint={`${reviews.bodyHint} ${community.markdown}`}
      />
      <div role="alert">{problem && <p className="notice notice-alert">{problem}</p>}</div>
      <div className="flex flex-wrap items-center gap-4">
        <button type="submit" disabled={pending} className="btn btn-play">
          {pending ? community.sending : mine ? reviews.update : reviews.publish}
        </button>
        {mine && (
          <button
            type="button"
            disabled={pending}
            className="link py-2 text-alert"
            onClick={() =>
              run(
                () => deleteReviewAction(slug),
                () => setDraft(EMPTY),
              )
            }
          >
            {reviews.delete}
          </button>
        )}
      </div>
    </form>
  );
}
