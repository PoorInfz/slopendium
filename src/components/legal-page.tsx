import { Markdown } from "@/components/ui/markdown";
import { getLegalPage } from "@/lib/legal";

export async function LegalPage({ name }: { name: "privacy" | "rules" }) {
  const { title, intro, sections, updated } = await getLegalPage(name);
  return (
    <article className="mx-auto max-w-2xl px-4 pt-12 sm:px-6">
      <h1 className="heading text-5xl">{title}</h1>
      <p className="mt-5 text-lg text-muted">{intro}</p>
      {sections.map((section) => (
        <section key={section.title} className="mt-10">
          <h2 className="mb-3 text-2xl">{section.title}</h2>
          <Markdown>{section.body}</Markdown>
        </section>
      ))}
      <p className="mt-12 text-sm text-muted">{updated}</p>
    </article>
  );
}
