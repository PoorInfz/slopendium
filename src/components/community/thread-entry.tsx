"use client";

import { ThumbsUp } from "lucide-react";
import { type ReactNode, useState, useTransition } from "react";
import { useDictionary } from "#dictionary";
import { FEEDBACK_STATUSES } from "@/lib/catalog";
import { format } from "@/lib/format";
import type { ActionResult } from "@/server/action-kit";
import { MessageForm } from "./composer";

export type ThreadActions = {
  reply: (id: string, body: string) => Promise<ActionResult>;
  edit: (id: string, body: string) => Promise<ActionResult>;
  remove: (id: string) => Promise<ActionResult>;
  toggleHelpful?: (id: string) => Promise<ActionResult>;
  setStatus?: (id: string, status: string) => Promise<ActionResult>;
};

type ThreadEntryProps = {
  entry: {
    id: string;
    author: string;
    bodyMd: string | null;
    helpfulCount?: number;
    votedHelpful?: boolean;
    status?: string;
  };
  // Only the actions this viewer can take are offered.
  permissions: { signedIn: boolean; edit: boolean; delete: boolean };
  actions: ThreadActions;
  // The header and the text arrive already rendered from the server.
  header: ReactNode;
  report?: ReactNode;
  children: ReactNode;
};

export function ThreadEntry({ entry, permissions, actions, header, report, children }: ThreadEntryProps) {
  const { thread, feedback, community, errors } = useDictionary();
  const { toggleHelpful, setStatus } = actions;
  const helpfulCount = entry.helpfulCount ?? 0;
  const [mode, setMode] = useState<"read" | "reply" | "edit" | "delete">("read");
  const [problem, setProblem] = useState<string | null>(null);
  const [pending, startTransition] = useTransition();
  const close = () => setMode("read");
  const run = (action: () => Promise<ActionResult>) =>
    startTransition(async () => {
      setProblem(null);
      const result = await action().catch((): ActionResult => ({ ok: false, message: errors.saveFailed }));
      if (!result.ok) setProblem(result.message);
      close();
    });

  return (
    <>
      <div className="flex flex-wrap items-center gap-x-4 gap-y-1">
        {header}
        {setStatus && entry.status && (
          <label className="ml-auto flex items-center gap-2 text-sm">
            <span className="text-muted">{feedback.status}</span>
            <select
              value={entry.status}
              disabled={pending}
              aria-label={feedback.changeStatus}
              onChange={(event) => run(() => setStatus(entry.id, event.target.value))}
              className="input min-h-9! w-auto py-1! text-sm!"
            >
              {FEEDBACK_STATUSES.map((status) => (
                <option key={status} value={status}>
                  {feedback.statuses[status]}
                </option>
              ))}
            </select>
          </label>
        )}
      </div>

      {mode === "edit" ? (
        <div className="mt-3">
          <MessageForm
            label={community.edit}
            initial={entry.bodyMd ?? ""}
            submitLabel={community.saveChanges}
            onSubmit={(body) => actions.edit(entry.id, body)}
            onDone={close}
            onCancel={close}
          />
        </div>
      ) : (
        <div className="mt-2 max-w-prose">{children}</div>
      )}

      {mode !== "edit" && permissions.signedIn && (
        <div className="mt-2 flex flex-wrap items-center gap-x-5 text-sm">
          {toggleHelpful && (
            <button
              type="button"
              aria-pressed={entry.votedHelpful}
              aria-label={format(feedback.helpfulCount, { count: helpfulCount })}
              disabled={pending || permissions.edit}
              onClick={() => run(() => toggleHelpful(entry.id))}
              className="flex min-h-10 items-center gap-1.5 text-muted enabled:hover:text-ink aria-pressed:font-semibold aria-pressed:text-crew-ink"
            >
              <ThumbsUp aria-hidden size={15} />
              {feedback.helpful} {helpfulCount > 0 && <span className="font-mono">{helpfulCount}</span>}
            </button>
          )}
          <button
            type="button"
            onClick={() => setMode(mode === "reply" ? "read" : "reply")}
            className="min-h-10 font-semibold hover:underline"
          >
            {thread.reply}
          </button>
          {permissions.edit && (
            <button type="button" onClick={() => setMode("edit")} className="min-h-10 text-muted hover:underline">
              {community.edit}
            </button>
          )}
          {permissions.delete &&
            (mode === "delete" ? (
              <>
                <button
                  type="button"
                  disabled={pending}
                  onClick={() => run(() => actions.remove(entry.id))}
                  className="min-h-10 font-semibold text-alert hover:underline"
                >
                  {community.confirmDelete}
                </button>
                <button type="button" onClick={close} className="min-h-10 hover:underline">
                  {community.cancel}
                </button>
              </>
            ) : (
              <button type="button" onClick={() => setMode("delete")} className="min-h-10 text-muted hover:underline">
                {community.delete}
              </button>
            ))}
          {report}
        </div>
      )}
      {!permissions.signedIn && helpfulCount > 0 && (
        <p className="mt-2 flex items-center gap-1.5 text-sm text-muted">
          <ThumbsUp aria-hidden size={15} />
          {format(feedback.helpfulCount, { count: helpfulCount })}
        </p>
      )}

      {problem && (
        <p role="alert" className="notice notice-alert mt-3">
          {problem}
        </p>
      )}
      {mode === "reply" && (
        <div className="mt-3">
          <MessageForm
            label={format(thread.replyTo, { author: entry.author })}
            rows={3}
            submitLabel={thread.reply}
            onSubmit={(body) => actions.reply(entry.id, body)}
            onDone={close}
            onCancel={close}
          />
        </div>
      )}
    </>
  );
}
