import { LoginHint } from "@/components/community/login-hint";
import { Signature } from "@/components/game/creator-link";
import { ActionButton } from "@/components/ui/action-button";
import { Plate } from "@/components/ui/plate";
import type { CurrentUser } from "@/lib/auth/session";
import { format } from "@/lib/format";
import { getDictionary } from "@/lib/i18n";
import { proposalUrl } from "@/lib/validation/proposal";
import { joinTeamAction, leaveTeamAction } from "@/server/proposal-actions";
import { getTeam, type Proposal } from "@/server/proposal-queries";
import { JoinForm } from "./team-forms";

export async function TeamTab({ proposal, viewer }: { proposal: Proposal; viewer: CurrentUser | null }) {
  const { proposal: text, collaboratorRole } = await getDictionary();
  const { slug } = proposal;
  const team = await getTeam(proposal.id);
  const mine = team.find((member) => member.userId === viewer?.id) ?? null;
  const canRemove = viewer !== null && (viewer.id === proposal.authorId || viewer.role === "ADMIN");

  return (
    <div className="grid gap-10">
      <Plate className="p-7">
        {!viewer ? (
          <LoginHint returnTo={proposalUrl(slug, { tab: "team" })}>{text.teamLogin}</LoginHint>
        ) : viewer.id === proposal.authorId ? (
          <p>{text.teamOwner}</p>
        ) : (
          <JoinForm
            // Al apuntarse o salir, el formulario se rehace con lo guardado.
            key={mine ? "dentro" : "fuera"}
            mine={mine && { role: mine.role, note: mine.note }}
            join={joinTeamAction.bind(null, slug)}
            leave={leaveTeamAction.bind(null, slug, viewer.id)}
          />
        )}
      </Plate>
      <section aria-labelledby="equipo-titulo">
        <h2 id="equipo-titulo" className="heading mb-5 text-3xl">
          {text.teamTitle}
        </h2>
        {team.length === 0 ? (
          <p className="text-muted">{text.teamEmpty}</p>
        ) : (
          <ul className="grid gap-4 sm:grid-cols-2">
            {team.map((member) => (
              <li key={member.userId} className="rounded-xl border border-line bg-raised p-5">
                <div className="flex flex-wrap items-center justify-between gap-x-4">
                  <Signature handle={member.authorX} author={member.author} />
                  <span className="flex items-center gap-2 font-semibold text-crew-ink">
                    <span aria-hidden className="led led-crew" />
                    {collaboratorRole[member.role]}
                  </span>
                </div>
                {member.note && <p className="mt-2 [overflow-wrap:anywhere]">{member.note}</p>}
                {canRemove && (
                  <div className="mt-2">
                    <ActionButton
                      description={format(text.removeMember, { author: member.author })}
                      action={leaveTeamAction.bind(null, slug, member.userId)}
                    >
                      {text.remove}
                    </ActionButton>
                  </div>
                )}
              </li>
            ))}
          </ul>
        )}
      </section>
    </div>
  );
}
