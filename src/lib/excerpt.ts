// First lines of a Markdown text as plain text. On the shelf the whole box is a link, so
// there can't be other links inside.
export function excerpt(markdown: string, max = 320): string {
  const text = markdown
    .replace(/```[\s\S]*?(```|$)/g, " ")
    .replace(/!\[[^\]]*\]\([^)]*\)/g, " ")
    .replace(/\[([^\]]*)\]\([^)]*\)/g, "$1")
    .replace(/^\s*(#{1,6}|>|[-*+]|\d+\.)\s+/gm, "")
    .replace(/[*_~`]{1,3}(\S(?:[^\n]*?\S)??)[*_~`]{1,3}/g, "$1")
    .replace(/\s+/g, " ")
    .trim();
  return text.length > max ? `${text.slice(0, max).replace(/\s+\S*$/, "")}…` : text;
}

// The content of the code blocks, without the fences or the surrounding text.
export function codeIn(markdown: string): string {
  const blocks = [...markdown.matchAll(/^```[^\n]*\n([\s\S]*?)^```/gm)].map((match) => match[1]?.trimEnd());
  return blocks.length > 0 ? blocks.join("\n") : markdown;
}
