import { useDictionary } from "#dictionary";
import Link from "next/link";
import { format } from "@/lib/format";

export function Pagination({ page, pages, href }: { page: number; pages: number; href: (page: number) => string }) {
  const { community } = useDictionary();
  if (pages === 1) return null;
  return (
    <nav aria-label={community.pages} className="mt-10 flex items-center justify-center gap-5">
      {page > 1 && (
        <Link href={href(page - 1)} className="btn">
          {community.previous}
        </Link>
      )}
      <span className="font-mono text-sm">{format(community.page, { page, pages })}</span>
      {page < pages && (
        <Link href={href(page + 1)} className="btn">
          {community.next}
        </Link>
      )}
    </nav>
  );
}
