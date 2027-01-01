"use client";

import { useDictionary } from "#dictionary";
import { BoxStage } from "@/components/game/box-stage";
import type { BoxGame } from "@/components/game/cover";
import { CryptoNotice } from "@/components/game/crypto-notice";
import { Box } from "@/components/game/game-box";
import { NetworkLogo } from "@/components/game/network-logo";
import { GameCase } from "@/components/game/game-case";
import { Markdown } from "@/components/ui/markdown";
import {
  CLOSED_SOURCE,
  CONTRIBUTION_ROLES,
  CRYPTO_FLAGS,
  CRYPTO_NETWORKS,
  ENGINES,
  GAME_NETWORKS,
  GAME_STATUSES,
  GENRES,
  OPEN_LICENSES,
  PLATFORMS,
  VIBE_TOOLS,
} from "@/lib/catalog";
import { excerpt } from "@/lib/excerpt";
import { format } from "@/lib/format";
import { type FieldErrors, toFieldErrors } from "@/lib/validation/form";
import {
  GAME_STEPS,
  type GameInput,
  gameSchema,
  MAX_CRYPTO_PURPOSE,
  MAX_SUMMARY,
  MAX_TAGS,
  MAX_VIBE_TOOLS,
  slugify,
  withSteam,
} from "@/lib/validation/game";
import { optionalXHandle } from "@/lib/validation/links";
import { saveGameAction } from "@/server/game-actions";
import { Choices, ListField, RadioCards, RadioKeys, SelectField, TextArea, TextField } from "./fields";
import { GalleryField, ThumbnailField } from "./image-fields";
import { StepForm, useDraft } from "./step-form";

// In the form, a dropdown may still have nothing chosen.
export type GameDraft = Omit<GameInput, "status" | "engine" | "licenseCode" | "crypto"> & {
  status: GameInput["status"] | "";
  engine: GameInput["engine"] | "";
  licenseCode: GameInput["licenseCode"] | "";
  crypto: GameInput["crypto"] | "";
};

type StepProps = {
  draft: GameDraft;
  errors: FieldErrors;
  set: <Name extends keyof GameDraft>(name: Name, value: GameDraft[Name]) => void;
};

const toOptions = <Code extends string>(codes: readonly Code[], labels: Record<Code, string>) =>
  codes.map((code) => ({ value: code, label: labels[code] }));

function BasicsStep({ draft, errors, set, slug }: StepProps & { slug: string | null }) {
  const dictionary = useDictionary();
  const { fields } = dictionary.submit;
  return (
    <>
      <TextField
        label={fields.title}
        value={draft.title}
        maxLength={60}
        onChange={(value) => set("title", value)}
        error={errors.title}
        hint={slug ? fields.slugKept : format(fields.slugHint, { slug: slugify(draft.title) })}
      />
      <TextField
        label={fields.summary}
        value={draft.summary}
        maxLength={MAX_SUMMARY}
        onChange={(value) => set("summary", value)}
        error={errors.summary}
        hint={format(fields.summaryHint, { count: draft.summary.length, max: MAX_SUMMARY })}
      />
      <TextArea
        label={fields.description}
        value={draft.descriptionMd}
        rows={10}
        onChange={(value) => set("descriptionMd", value)}
        error={errors.descriptionMd}
        hint={fields.descriptionHint}
      />
      <Choices
        label={fields.genre}
        values={draft.genre}
        max={3}
        options={toOptions(GENRES, dictionary.genre)}
        onChange={(values) => set("genre", values)}
        error={errors.genre}
        hint={fields.genreHint}
      />
      <Choices
        label={fields.platforms}
        values={draft.platforms}
        options={toOptions(
          PLATFORMS.filter((code) => code !== "steam"),
          dictionary.platform,
        )}
        onChange={(values) => set("platforms", values)}
        error={errors.platforms}
      />
      <div className="grid gap-6 sm:grid-cols-2">
        <SelectField
          label={fields.engine}
          value={draft.engine}
          empty={fields.choose}
          options={toOptions(ENGINES, dictionary.engine)}
          onChange={(value) => {
            set("engine", value);
            if (value === "roblox" && draft.platforms.length === 0) set("platforms", ["roblox"]);
          }}
          error={errors.engine}
        />
        <SelectField
          label={fields.status}
          value={draft.status}
          empty={fields.choose}
          options={toOptions(GAME_STATUSES, dictionary.gameStatus)}
          onChange={(value) => set("status", value)}
          error={errors.status}
        />
      </div>
      <ListField
        label={fields.tags}
        optional
        values={draft.tags}
        max={MAX_TAGS}
        onChange={(values) => set("tags", values)}
        error={errors.tags}
        hint={format(fields.listHint, { max: MAX_TAGS })}
      />
    </>
  );
}

function CodeStep({ draft, errors, set }: StepProps) {
  const dictionary = useDictionary();
  const { fields } = dictionary.submit;
  const licenses = toOptions(OPEN_LICENSES, dictionary.license);
  const isClosed = draft.licenseCode === CLOSED_SOURCE;
  return (
    <>
      <RadioCards
        name="source"
        label={fields.source}
        value={isClosed ? "closed" : "open"}
        options={[
          { value: "open", label: fields.openSource, hint: fields.openSourceHint },
          { value: "closed", label: fields.closedSource, hint: fields.closedSourceHint },
        ]}
        onChange={(value) => set("licenseCode", value === "closed" ? CLOSED_SOURCE : "")}
      />
      {isClosed ? (
        <p className="notice">{fields.closedSourceNext}</p>
      ) : (
        <>
          <TextField
            type="url"
            label={fields.repo}
            value={draft.repoUrl}
            placeholder="https://"
            onChange={(value) => set("repoUrl", value)}
            error={errors.repoUrl}
            hint={fields.repoHint}
          />
          <SelectField
            label={fields.license}
            value={draft.licenseCode}
            empty={fields.choose}
            options={licenses}
            onChange={(value) => set("licenseCode", value)}
            error={errors.licenseCode}
          />
          <SelectField
            label={fields.licenseAssets}
            optional
            value={draft.licenseAssets}
            empty={fields.sameLicense}
            options={licenses}
            onChange={(value) => set("licenseAssets", value)}
            error={errors.licenseAssets}
            hint={fields.licenseAssetsHint}
          />
        </>
      )}
    </>
  );
}

function LinksStep({ draft, errors, set }: StepProps) {
  const dictionary = useDictionary();
  const { fields } = dictionary.submit;
  return (
    <>
      <TextField
        label={fields.creatorX}
        value={draft.creatorX}
        placeholder="@"
        onChange={(value) => set("creatorX", value)}
        error={errors.creatorX}
        hint={draft.creatorX.trim() ? fields.creatorXHint : `${fields.creatorXHint} ${fields.creatorXMissing}`}
      />
      <TextField
        type="url"
        optional={draft.engine !== "roblox"}
        label={draft.engine === "roblox" ? fields.robloxUrl : fields.demo}
        value={draft.demoUrl}
        placeholder={draft.engine === "roblox" ? "https://www.roblox.com/games/" : "https://"}
        onChange={(value) => set("demoUrl", value)}
        error={errors.demoUrl}
        hint={draft.engine === "roblox" ? fields.robloxUrlHint : undefined}
      />
      <TextField
        type="url"
        optional
        label={fields.steamUrl}
        value={draft.steamUrl}
        placeholder="https://store.steampowered.com/app/"
        onChange={(value) => set("steamUrl", value)}
        error={errors.steamUrl}
        hint={fields.steamUrlHint}
      />
      {(
        [
          ["downloadUrl", fields.download],
          ["websiteUrl", fields.website],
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
      <fieldset>
        <legend className="mb-3 font-display text-xl font-bold">{fields.networks}</legend>
        {errors.socialLinks && <p className="mb-3 font-semibold text-alert">{dictionary.errors[errors.socialLinks]}</p>}
        <div className="grid gap-5 sm:grid-cols-2">
          {GAME_NETWORKS.map((network) => (
            <TextField
              key={network}
              type="url"
              label={dictionary.network[network]}
              value={draft.socialLinks[network] ?? ""}
              placeholder="https://"
              onChange={(value) => set("socialLinks", { ...draft.socialLinks, [network]: value })}
            />
          ))}
        </div>
      </fieldset>
    </>
  );
}

function CryptoStep({ draft, errors, set, app }: StepProps & { app: string }) {
  const dictionary = useDictionary();
  const { crypto } = dictionary;
  const { fields } = dictionary.submit;
  return (
    <>
      <RadioCards
        name="crypto"
        label={fields.crypto}
        value={draft.crypto}
        options={[
          { value: "NONE", label: fields.cryptoNone, hint: fields.cryptoNoneHint },
          { value: "OPTIONAL", label: fields.cryptoOptional, hint: fields.cryptoOptionalHint },
          { value: "REQUIRED", label: fields.cryptoRequired, hint: fields.cryptoRequiredHint },
        ]}
        onChange={(value) => set("crypto", value)}
        error={errors.crypto}
      />
      {draft.crypto !== "" && draft.crypto !== "NONE" && (
        <>
          <RadioKeys
            name="crypto-network"
            label={fields.cryptoNetwork}
            value={draft.cryptoNetwork}
            options={CRYPTO_NETWORKS.map((network) => ({
              value: network,
              label: crypto.networks[network],
              icon: <NetworkLogo network={network} className="size-6 rounded-md" />,
            }))}
            onChange={(value) => set("cryptoNetwork", value)}
            error={errors.cryptoNetwork}
          />
          <TextField
            label={fields.cryptoToken}
            optional
            value={draft.cryptoToken}
            maxLength={13}
            onChange={(value) => set("cryptoToken", value)}
            error={errors.cryptoToken}
            hint={fields.cryptoTokenHint}
          />
          <TextArea
            label={fields.cryptoPurpose}
            value={draft.cryptoPurpose}
            rows={3}
            maxLength={MAX_CRYPTO_PURPOSE}
            onChange={(value) => set("cryptoPurpose", value)}
            error={errors.cryptoPurpose}
            hint={fields.cryptoPurposeHint}
          />
          <RadioCards
            name="crypto-value"
            label={fields.cryptoValue}
            value={draft.cryptoRealValue ? "real" : "test"}
            options={[
              { value: "real", label: fields.cryptoReal, hint: fields.cryptoRealHint },
              { value: "test", label: fields.cryptoTest, hint: fields.cryptoTestHint },
            ]}
            onChange={(value) => set("cryptoRealValue", value === "real")}
          />
          {draft.cryptoRealValue && (
            <fieldset>
              <legend className="font-semibold">{fields.cryptoFlags}</legend>
              <p className="mt-1 mb-2 text-sm text-muted">{fields.cryptoFlagsHint}</p>
              {CRYPTO_FLAGS.map((flag) => (
                <label key={flag} className="flex min-h-11 items-start gap-3 py-2">
                  <input
                    type="checkbox"
                    checked={draft.cryptoFlags.includes(flag)}
                    onChange={(event) =>
                      set(
                        "cryptoFlags",
                        event.target.checked
                          ? [...draft.cryptoFlags, flag]
                          : draft.cryptoFlags.filter((other) => other !== flag),
                      )
                    }
                    className="mt-0.5 size-5 shrink-0 accent-lab-ink"
                  />
                  {crypto.reasons[flag]}
                </label>
              ))}
            </fieldset>
          )}
          <TextField
            type="url"
            label={fields.cryptoContract}
            optional
            value={draft.cryptoContractUrl}
            placeholder="https://"
            onChange={(value) => set("cryptoContractUrl", value)}
            error={errors.cryptoContractUrl}
            hint={fields.cryptoContractHint}
          />
          <TextField
            type="url"
            label={fields.cryptoAudit}
            optional
            value={draft.cryptoAuditUrl}
            placeholder="https://"
            onChange={(value) => set("cryptoAuditUrl", value)}
            error={errors.cryptoAuditUrl}
            hint={fields.cryptoAuditHint}
          />
          <CryptoNotice
            app={app}
            heading={
              <h3 id="crypto-title" className="font-display text-xl font-bold">
                {fields.cryptoPreview}
              </h3>
            }
            game={{
              crypto: draft.crypto,
              cryptoNetwork: draft.cryptoNetwork || null,
              cryptoToken: draft.cryptoToken.trim().replace(/^\$/, "") || null,
              cryptoPurpose: draft.cryptoPurpose.trim() || null,
              cryptoRealValue: draft.cryptoRealValue,
              cryptoFlags: draft.cryptoFlags,
              cryptoContractUrl: draft.cryptoContractUrl.trim() || null,
              cryptoAuditUrl: draft.cryptoAuditUrl.trim() || null,
            }}
          />
        </>
      )}
    </>
  );
}

export type RemixOption = { id: string; title: string };

function VibeStep({ draft, errors, set, proposals }: StepProps & { proposals: RemixOption[] }) {
  const { fields } = useDictionary().submit;
  return (
    <>
      <ListField
        label={fields.vibeStack}
        optional
        values={draft.vibeStack}
        max={MAX_VIBE_TOOLS}
        suggestions={VIBE_TOOLS}
        onChange={(values) => set("vibeStack", values)}
        error={errors.vibeStack}
        hint={format(fields.vibeStackHint, { max: MAX_VIBE_TOOLS })}
      />
      <TextArea
        label={fields.vibeLog}
        optional
        value={draft.vibeLogMd}
        rows={7}
        onChange={(value) => set("vibeLogMd", value)}
        error={errors.vibeLogMd}
        hint={fields.vibeLogHint}
      />
      <TextArea
        label={fields.seedPrompt}
        optional
        mono
        value={draft.seedPrompt}
        rows={7}
        onChange={(value) => set("seedPrompt", value)}
        error={errors.seedPrompt}
        hint={fields.seedPromptHint}
      />
      <SelectField
        label={fields.remixOf}
        value={draft.remixOfProposalId}
        empty={fields.notRemix}
        options={proposals.map(({ id, title }) => ({ value: id, label: title }))}
        onChange={(value) => set("remixOfProposalId", value)}
        error={errors.remixOfProposalId}
      />
    </>
  );
}

function TeamStep({ draft, errors, set }: StepProps) {
  const dictionary = useDictionary();
  const { fields } = dictionary.submit;
  return (
    <>
      <label className="flex min-h-11 items-center gap-3 text-lg font-semibold">
        <input
          type="checkbox"
          checked={draft.seekingContributors}
          onChange={(event) => set("seekingContributors", event.target.checked)}
          className="size-5 accent-crew-ink"
        />
        {fields.seeking}
      </label>
      {draft.seekingContributors && (
        <Choices
          label={fields.roles}
          values={draft.contributionRoles}
          options={toOptions(CONTRIBUTION_ROLES, dictionary.contributionRole)}
          onChange={(values) => set("contributionRoles", values)}
          error={errors.contributionRoles}
        />
      )}
      <TextField
        type="url"
        label={fields.issues}
        optional
        value={draft.issuesUrl}
        placeholder="https://"
        onChange={(value) => set("issuesUrl", value)}
        error={errors.issuesUrl}
      />
      <TextField
        type="url"
        label={fields.contributing}
        optional
        value={draft.contributingUrl}
        placeholder="https://"
        onChange={(value) => set("contributingUrl", value)}
        error={errors.contributingUrl}
      />
      <TextArea
        label={fields.localSetup}
        optional
        mono
        value={draft.localSetupMd}
        rows={5}
        onChange={(value) => set("localSetupMd", value)}
        error={errors.localSetupMd}
        hint={fields.localSetupHint}
      />
    </>
  );
}

const TRANSPARENT = "data:image/gif;base64,R0lGODlhAQABAIAAAAAAAP///yH5BAEAAAAALAAAAAABAAEAAAIBRAA7";

function Preview({ draft, author }: { draft: GameDraft; author: string }) {
  const { submit } = useDictionary();
  const handle = optionalXHandle.safeParse(draft.creatorX);
  const description = draft.descriptionMd.trim() || submit.previewDescription;
  const game: BoxGame = {
    title: draft.title.trim() || submit.previewTitle,
    thumbnailUrl: draft.thumbnailUrl || TRANSPARENT,
    creatorX: handle.success ? handle.data : null,
    author,
    genre: draft.genre,
    engine: draft.engine || "other",
    platforms: withSteam(draft.platforms, draft.steamUrl),
    status: draft.status || "PROTOTYPE",
    licenseCode: draft.licenseCode || "OTHER",
    crypto: draft.crypto || "NONE",
    cryptoNetwork: draft.cryptoNetwork || null,
    cryptoRealValue: draft.cryptoRealValue,
    cryptoFlags: draft.cryptoFlags,
    cryptoContractUrl: draft.cryptoContractUrl || null,
    cryptoAuditUrl: draft.cryptoAuditUrl || null,
  };
  return (
    <section aria-labelledby="preview">
      <h2 id="preview" className="mb-4 text-2xl">
        {submit.preview}
      </h2>
      <p className="mb-2 text-sm text-muted">{submit.previewBox}</p>
      <div className="w-48">
        <BoxStage>
          <Box game={game} instructions={excerpt(description)} />
        </BoxStage>
      </div>
      <p className="mt-2 max-w-72 text-sm text-muted">{draft.summary.trim() || submit.previewSummary}</p>
      <p className="mt-8 mb-2 text-sm text-muted">{submit.previewCase}</p>
      <GameCase game={game}>
        <Markdown>{description}</Markdown>
      </GameCase>
    </section>
  );
}

type GameFormProps = {
  slug: string | null;
  initial: GameDraft;
  proposals: RemixOption[];
  author: string;
  app: string;
  // The proposal from The Lab that becomes this game.
  fromProposal?: string;
};

// A choice in one field can fix the error in another.
const RELATED = {
  engine: ["demoUrl"],
  crypto: ["cryptoNetwork", "cryptoPurpose"],
  licenseCode: ["repoUrl", "demoUrl"],
  steamUrl: ["demoUrl"],
  downloadUrl: ["demoUrl"],
  websiteUrl: ["demoUrl"],
};

export function GameForm({ slug, initial, proposals, author, app, fromProposal }: GameFormProps) {
  const { submit } = useDictionary();
  const { draft, errors, setErrors, set, update, isDirty } = useDraft(initial, RELATED);
  const stepProps = { draft, errors, set };

  return (
    <div className="grid gap-x-14 gap-y-14 lg:grid-cols-[minmax(0,1fr)_24rem]">
      <StepForm
        steps={GAME_STEPS.map(({ id, fields }) => ({ id, fields, label: submit.steps[id] }))}
        isNew={slug === null}
        isDirty={isDirty}
        errors={errors}
        setErrors={setErrors}
        validate={() => {
          const result = gameSchema.safeParse(draft);
          return result.success ? {} : toFieldErrors(result.error);
        }}
        save={() => saveGameAction(slug, draft as GameInput, fromProposal)}
        publishLabel={submit.publish}
      >
        {(step) => (
          <>
            {step === "basics" && <BasicsStep {...stepProps} slug={slug} />}
            {step === "code" && <CodeStep {...stepProps} />}
            {step === "box" && (
              <>
                <ThumbnailField
                  value={draft.thumbnailUrl}
                  onChange={(url) => set("thumbnailUrl", url)}
                  error={errors.thumbnailUrl}
                />
                <GalleryField
                  values={draft.galleryUrls}
                  onChange={(change) => update("galleryUrls", change)}
                  error={errors.galleryUrls}
                />
                <TextField
                  type="url"
                  label={submit.fields.trailer}
                  optional
                  value={draft.trailerUrl}
                  placeholder="https://"
                  onChange={(value) => set("trailerUrl", value)}
                  error={errors.trailerUrl}
                  hint={submit.fields.trailerHint}
                />
              </>
            )}
            {step === "links" && <LinksStep {...stepProps} />}
            {step === "crypto" && <CryptoStep {...stepProps} app={app} />}
            {step === "vibe" && <VibeStep {...stepProps} proposals={proposals} />}
            {step === "team" && <TeamStep {...stepProps} />}
          </>
        )}
      </StepForm>
      <aside className="min-w-0 lg:sticky lg:top-6 lg:self-start">
        <Preview draft={draft} author={author} />
      </aside>
    </div>
  );
}
