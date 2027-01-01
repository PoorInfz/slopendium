import { useDictionary } from "#dictionary";
import type { ReactNode } from "react";
import { Signature } from "@/components/game/creator-link";
import { ReportButton } from "@/components/moderation/report-button";
import { Markdown } from "@/components/ui/markdown";
import type { CurrentUser } from "@/lib/auth/session";
import { timeAgo } from "@/lib/dates";
import type { ThreadEntryData, ThreadNode } from "@/server/threads";
import { type ThreadActions, ThreadEntry } from "./thread-entry";

type ThreadListProps<Entry extends ThreadEntryData> = {
  threads: ThreadNode<Entry>[];
  viewer: CurrentUser | null;
  // Whoever published the game or the proposal: their messages are marked.
  ownerId: string;
  actions: ThreadActions;
  reportAs: "FEEDBACK" | "COMMENT";
  // The thread's label and status. Only on the first message.
  tag: (entry: Entry) => ReactNode;
  status?: (entry: Entry) => ReactNode;
};
type ItemProps<Entry extends ThreadEntryData> = Omit<ThreadListProps<Entry>, "threads"> & {
  node: ThreadNode<Entry>;
  depth: number;
};

// From this level on, replies stop being indented so they fit on a phone.
const MAX_INDENT = 3;

function ThreadItem<Entry extends ThreadEntryData>({ node, depth, ...props }: ItemProps<Entry>) {
  const { thread, community, locale } = useDictionary();
  const { viewer, ownerId, actions, reportAs, tag, status } = props;
  const { replies, ...entry } = node;
  const isOwn = viewer?.id === node.authorId;
  return (
    <>
      {node.bodyMd === null ? (
        <p className="py-2 text-muted italic">{thread.deleted}</p>
      ) : (
        <ThreadEntry
          entry={entry}
          permissions={{ signedIn: viewer !== null, edit: isOwn, delete: isOwn || viewer?.role === "ADMIN" }}
          actions={depth === 0 ? actions : { ...actions, setStatus: undefined }}
          report={
            !isOwn && <ReportButton target={{ type: reportAs, id: node.id }} title={node.author} className="min-h-10" />
          }
          header={
            <>
              {depth === 0 && tag(node)}
              <Signature handle={node.authorX} author={node.author} />
              {node.authorId === ownerId && <span className="tag">{community.creator}</span>}
              <span className="text-sm text-muted">
                {timeAgo(node.createdAt, locale)}
                {node.isEdited && ` (${community.edited})`}
              </span>
              {depth === 0 && status?.(node)}
            </>
          }
        >
          <Markdown>{node.bodyMd}</Markdown>
        </ThreadEntry>
      )}
      {replies.length > 0 && (
        <ul className={`mt-4 grid gap-5 ${depth < MAX_INDENT ? "border-l-2 border-line pl-4 sm:pl-6" : ""}`}>
          {replies.map((reply) => (
            <li key={reply.id}>
              <ThreadItem node={reply} depth={depth + 1} {...props} />
            </li>
          ))}
        </ul>
      )}
    </>
  );
}

export function ThreadList<Entry extends ThreadEntryData>({ threads, ...props }: ThreadListProps<Entry>) {
  return (
    <ul className="divide-y divide-line border-t border-line">
      {threads.map((node) => (
        <li key={node.id} className="py-6">
          <ThreadItem node={node} depth={0} {...props} />
        </li>
      ))}
    </ul>
  );
}
