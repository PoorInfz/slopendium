"use client";

import { useState } from "react";
import { useDictionary } from "#dictionary";
import { SelectField, TextField } from "@/components/submit/fields";
import { useAction } from "@/components/ui/action-button";
import { COLLABORATOR_ROLES } from "@/lib/catalog";
import type { ActionResult } from "@/server/action-kit";

type Role = (typeof COLLABORATOR_ROLES)[number];
type JoinFormProps = {
  mine: { role: Role; note: string | null } | null;
  join: (role: string, note: string) => Promise<ActionResult>;
  leave: () => Promise<ActionResult>;
};

export function JoinForm({ mine, join, leave }: JoinFormProps) {
  const { proposal, collaboratorRole, submit } = useDictionary();
  const [role, setRole] = useState<Role | "">(mine?.role ?? "");
  const [note, setNote] = useState(mine?.note ?? "");
  const { run, pending, alert } = useAction();
  return (
    <form
      className="grid gap-6"
      onSubmit={(event) => {
        event.preventDefault();
        run(() => join(role, note));
      }}
    >
      <h2 className="text-2xl">{mine ? proposal.joined : proposal.join}</h2>
      <div className="grid gap-6 sm:grid-cols-[14rem_1fr]">
        <SelectField
          label={proposal.role}
          value={role}
          empty={submit.fields.choose}
          options={COLLABORATOR_ROLES.map((value) => ({ value, label: collaboratorRole[value] }))}
          onChange={setRole}
        />
        <TextField
          label={proposal.note}
          optional
          value={note}
          maxLength={300}
          onChange={setNote}
          hint={proposal.noteHint}
        />
      </div>
      <div role="alert">{alert}</div>
      <div className="flex flex-wrap items-center gap-5">
        <button type="submit" disabled={pending} className="btn btn-crew">
          {mine ? proposal.updateSubmit : proposal.joinSubmit}
        </button>
        {mine && (
          <button type="button" disabled={pending} onClick={() => run(leave)} className="link py-2 text-alert">
            {proposal.leave}
          </button>
        )}
      </div>
    </form>
  );
}

type LinkGameFormProps = {
  games: { slug: string; title: string }[];
  link: (gameSlug: string) => Promise<ActionResult>;
};

export function LinkGameForm({ games, link }: LinkGameFormProps) {
  const { proposal } = useDictionary();
  const [game, setGame] = useState("");
  const { run, pending, alert } = useAction();
  return (
    <form
      className="grid max-w-xl gap-4"
      onSubmit={(event) => {
        event.preventDefault();
        if (game) run(() => link(game));
      }}
    >
      <div className="flex flex-wrap items-end gap-3">
        <div className="min-w-56 flex-1">
          <SelectField
            label={proposal.graduateLink}
            value={game}
            empty={proposal.graduateChoose}
            options={games.map(({ slug, title }) => ({ value: slug, label: title }))}
            onChange={setGame}
          />
        </div>
        <button type="submit" disabled={pending || !game} className="btn">
          {proposal.graduateSubmit}
        </button>
      </div>
      <div role="alert">{alert}</div>
    </form>
  );
}
