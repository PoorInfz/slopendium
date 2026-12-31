"use client";

import { useDictionary } from "#dictionary";
import { Choices, SelectField, TextArea, TextField } from "@/components/submit/fields";
import { StepForm, useDraft } from "@/components/submit/step-form";
import { AI_FOCUSES, GENRES, PROPOSAL_STATUSES } from "@/lib/catalog";
import { format } from "@/lib/format";
import { toFieldErrors } from "@/lib/validation/form";
import { MAX_PITCH, PROPOSAL_STEPS, type ProposalInput, proposalSchema } from "@/lib/validation/proposal";
import { saveProposalAction } from "@/server/proposal-actions";
import { Cassette } from "./cassette";

type ProposalFormProps = {
  slug: string | null;
  initial: ProposalInput;
  games: { id: string; title: string }[];
  author: string;
  authorX: string | null;
  // Con un juego enlazado, el estado queda fijado en "Publicada en catálogo".
  isReleased: boolean;
};

const STATUSES = PROPOSAL_STATUSES.filter((status) => status !== "RELEASED");

export function ProposalForm({ slug, initial, games, author, authorX, isReleased }: ProposalFormProps) {
  const dictionary = useDictionary();
  const { lab, submit } = dictionary;
  const { fields } = lab;
  const { draft, errors, setErrors, set, isDirty } = useDraft(initial);

  const longFields = {
    design: [
      { name: "gddCoreLoopMd", label: fields.coreLoop, hint: fields.coreLoopHint, rows: 6, optional: false },
      { name: "gddMechanicsMd", label: fields.mechanics, hint: fields.mechanicsHint, rows: 6, optional: false },
      { name: "gddVisualStyleMd", label: fields.visualStyle, hint: "", rows: 4, optional: true },
      { name: "gddArchitectureMd", label: fields.architecture, hint: fields.architectureHint, rows: 5, optional: true },
    ],
    prompts: [
      { name: "seedPromptsMd", label: fields.seedPrompts, hint: fields.seedPromptsHint, rows: 9, optional: true },
    ],
  } as const;
  const renderLong = (list: (typeof longFields)["design" | "prompts"]) =>
    list.map(({ name, label, hint, rows, optional }) => (
      <TextArea
        key={name}
        label={label}
        optional={optional}
        mono={name === "seedPromptsMd"}
        rows={rows}
        value={draft[name]}
        onChange={(value) => set(name, value)}
        error={errors[name]}
        hint={`${hint} ${fields.markdown}`.trim()}
      />
    ));

  return (
    <div className="grid gap-x-14 gap-y-14 lg:grid-cols-[minmax(0,1fr)_22rem]">
      <StepForm
        tone="lab"
        steps={PROPOSAL_STEPS.map(({ id, fields: names }) => ({ id, fields: names, label: lab.steps[id] }))}
        isNew={slug === null}
        isDirty={isDirty}
        errors={errors}
        setErrors={setErrors}
        validate={() => {
          const result = proposalSchema.safeParse(draft);
          return result.success ? {} : toFieldErrors(result.error);
        }}
        save={() => saveProposalAction(slug, draft)}
        publishLabel={lab.publish}
      >
        {(step) => (
          <>
            {step === "idea" && (
              <>
                <TextField
                  label={fields.title}
                  value={draft.title}
                  maxLength={60}
                  onChange={(value) => set("title", value)}
                  error={errors.title}
                />
                <TextArea
                  label={fields.pitch}
                  rows={3}
                  value={draft.pitch}
                  maxLength={MAX_PITCH}
                  onChange={(value) => set("pitch", value)}
                  error={errors.pitch}
                  hint={format(fields.pitchHint, { count: draft.pitch.length, max: MAX_PITCH })}
                />
                <TextField
                  label={fields.audience}
                  optional
                  value={draft.targetAudience}
                  maxLength={200}
                  onChange={(value) => set("targetAudience", value)}
                  error={errors.targetAudience}
                  hint={fields.audienceHint}
                />
                <Choices
                  label={fields.genre}
                  max={3}
                  values={draft.genre}
                  options={GENRES.map((value) => ({ value, label: dictionary.genre[value] }))}
                  onChange={(values) => set("genre", values)}
                  error={errors.genre}
                />
                <Choices
                  label={fields.focus}
                  values={draft.aiFocus}
                  options={AI_FOCUSES.map((value) => ({ value, label: dictionary.aiFocus[value] }))}
                  onChange={(values) => set("aiFocus", values)}
                  error={errors.aiFocus}
                />
                {!isReleased && (
                  <SelectField
                    label={fields.status}
                    value={draft.status === "RELEASED" ? "" : draft.status}
                    empty={submit.fields.choose}
                    options={STATUSES.map((value) => ({ value, label: dictionary.proposalStatus[value] }))}
                    onChange={(value) => set("status", value || "DRAFT")}
                    error={errors.status}
                  />
                )}
              </>
            )}
            {step === "design" && renderLong(longFields.design)}
            {step === "prompts" && (
              <>
                {renderLong(longFields.prompts)}
                <div className="grid gap-6 sm:grid-cols-2">
                  {(
                    [
                      ["prototypeUrl", fields.prototype],
                      ["repoUrl", fields.repo],
                      ["boardUrl", fields.board],
                      ["discordUrl", fields.discord],
                    ] as const
                  ).map(([name, label]) => (
                    <TextField
                      key={name}
                      type="url"
                      optional
                      label={label}
                      value={draft[name]}
                      placeholder="https://"
                      onChange={(value) => set(name, value)}
                      error={errors[name]}
                    />
                  ))}
                </div>
                <SelectField
                  label={fields.remixOf}
                  value={draft.remixOfGameId}
                  empty={submit.fields.notRemix}
                  options={games.map(({ id, title }) => ({ value: id, label: title }))}
                  onChange={(value) => set("remixOfGameId", value)}
                  error={errors.remixOfGameId}
                />
              </>
            )}
          </>
        )}
      </StepForm>
      <aside className="lg:sticky lg:top-6 lg:self-start">
        <h2 className="mb-4 text-2xl">{lab.preview}</h2>
        <div className="tape-link">
          <Cassette proposal={{ title: draft.title.trim() || lab.previewTitle, author, authorX, genre: draft.genre }} />
        </div>
        <p className="mt-4 text-muted">{draft.pitch}</p>
      </aside>
    </div>
  );
}
