import "server-only";

export const COMMUNITY_PAGE_SIZE = 20;

export function paginate(total: number, requested: number, size = COMMUNITY_PAGE_SIZE) {
  const pages = Math.max(1, Math.ceil(total / size));
  const page = Math.min(requested, pages);
  return { page, pages, offset: (page - 1) * size };
}

// Lo que comparten el feedback de los juegos y las aportaciones de The Lab.
export type ThreadEntryData = {
  id: string;
  parentId: string | null;
  // null si ya no existe la cuenta. En ese caso tampoco hay texto.
  authorId: string | null;
  author: string;
  authorX: string | null;
  // null si se ha borrado o lo ha retirado la moderación.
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
  // Un mensaje borrado solo ocupa sitio si sostiene alguna respuesta.
  const prune = (list: ThreadNode<Entry>[]): ThreadNode<Entry>[] =>
    list
      .map((node) => ({ ...node, replies: prune(node.replies) }))
      .filter((node) => node.bodyMd !== null || node.replies.length > 0);
  return prune(rootIds.flatMap((id) => nodes.get(id) ?? []));
}
