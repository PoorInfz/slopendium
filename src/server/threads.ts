import "server-only";

export const COMMUNITY_PAGE_SIZE = 20;

export function paginate(total: number, requested: number, size = COMMUNITY_PAGE_SIZE) {
  const pages = Math.max(1, Math.ceil(total / size));
  const page = Math.min(requested, pages);
  return { page, pages, offset: (page - 1) * size };
}

// What game feedback and contributions to The Lab have in common.
export type ThreadEntryData = {
  id: string;
  parentId: string | null;
  // null if the account no longer exists. In that case there's no text either.
  authorId: string | null;
  author: string;
  authorX: string | null;
  // null if it was deleted or taken down by moderation.
  bodyMd: string | null;
  createdAt: Date;
  isEdited: boolean;
};
export type ThreadNode<Entry extends ThreadEntryData> = Entry & { replies: ThreadNode<Entry>[] };

export function buildThreads<Entry extends ThreadEntryData>(rows: Entry[], rootIds: string[]): ThreadNode<Entry>[] {
  const nodes = new Map(rows.map((row): [string, ThreadNode<Entry>] => [row.id, { ...row, replies: [] }]));
  for (const node of nodes.values()) {
    if (node.parentId) nodes.get(node.parentId)?.replies.push(node);
  }
  // A deleted message only takes up space if it holds a reply.
  const prune = (list: ThreadNode<Entry>[]): ThreadNode<Entry>[] =>
    list
      .map((node) => ({ ...node, replies: prune(node.replies) }))
      .filter((node) => node.bodyMd !== null || node.replies.length > 0);
  return prune(rootIds.flatMap((id) => nodes.get(id) ?? []));
}
