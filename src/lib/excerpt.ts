// Primeras líneas de un Markdown en texto plano. En la estantería la caja
// entera es un enlace, así que dentro no puede haber otros enlaces.
export function excerpt(markdown: string, max = 320): string {
  const text = markdown
    .replace(/```[\s\S]*?(```|$)/g, " ")
    .replace(/!\[[^\]]*\]\([^)]*\)/g, " ")
    .replace(/\[([^\]]*)\]\([^)]*\)/g, "$1")
    .replace(/^\s*(#{1,6}|>|[-*+]|\d+\.)\s+/gm, "")
    .replace(/[*_~`]{1,3}(\S(?:[^\n]*?\S)?)[*_~`]{1,3}/g, "$1")
    .replace(/\s+/g, " ")
    .trim();
  return text.length > max ? `${text.slice(0, max).replace(/\s+\S*$/, "")}…` : text;
}

// Contenido de los bloques de código, sin las vallas ni el texto que los rodea.
export function codeIn(markdown: string): string {
  const blocks = [...markdown.matchAll(/^```[^\n]*\n([\s\S]*?)^```/gm)].map((match) => match[1]?.trimEnd());
  return blocks.length > 0 ? blocks.join("\n") : markdown;
}
