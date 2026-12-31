import type { Metadata } from "next";
import Link from "next/link";
import { PadGlyph } from "@/components/brand/logo";
import { LabFilterForm } from "@/components/lab/lab-filters";
import { ProposalList } from "@/components/lab/proposal-list";
import { Pagination } from "@/components/ui/pagination";
import { Plate } from "@/components/ui/plate";
import { getDictionary } from "@/lib/i18n";
import { LAB_VIEWS, labUrl, parseLabFilters } from "@/lib/validation/proposal";
import { searchProposals } from "@/server/proposal-queries";

export async function generateMetadata(): Promise<Metadata> {
  const { lab } = await getDictionary();
  return { title: lab.title, description: lab.metaDescription, alternates: { canonical: "/ai-lab" } };
}

export default async function LabPage({ searchParams }: PageProps<"/ai-lab">) {
  const { lab } = await getDictionary();
  const filters = parseLabFilters(await searchParams);
  const { proposals, page, pages } = await searchProposals(filters);

  return (
    <div className="mx-auto max-w-6xl px-4 pt-10 sm:px-6">
      <div className="mb-9 flex flex-wrap items-end justify-between gap-x-10 gap-y-6">
        <div>
          <h1 className="heading text-5xl font-extrabold">{lab.title}</h1>
          <p className="mt-4 max-w-prose text-lg text-muted">{lab.intro}</p>
        </div>
        <Link href="/ai-lab/new" className="btn btn-lab">
          <PadGlyph id="rec" className="size-3.5" />
          {lab.new}
        </Link>
      </div>
      <Plate className="mb-8 grid gap-5 p-6">
        <nav aria-label={lab.viewsLabel} className="flex flex-wrap gap-2.5">
          {LAB_VIEWS.map((view) => (
            <Link
              key={view}
              href={labUrl({ ...filters, view, page: 1 })}
              scroll={false}
              aria-current={filters.view === view ? "page" : undefined}
              className="key"
            >
              <span aria-hidden className="led" />
              {lab.views[view]}
            </Link>
          ))}
        </nav>
        <LabFilterForm key={labUrl(filters)} filters={filters} />
      </Plate>
      <ProposalList proposals={proposals} empty={lab.empty} />
      <Pagination page={page} pages={pages} href={(target) => labUrl({ ...filters, page: target })} />
    </div>
  );
}
