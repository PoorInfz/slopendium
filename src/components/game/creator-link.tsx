import { useDictionary } from "#dictionary";
import Link from "next/link";
import { format } from "@/lib/format";

export function XIcon({ className }: { className?: string }) {
  return (
    <svg aria-hidden viewBox="0 0 24 24" className={className}>
      <path
        fill="none"
        stroke="currentColor"
        strokeWidth="2"
        d="M2.8 3h4.6l13.8 18h-4.6zM20.4 3l-7.3 8.1M10.4 14 4 21"
      />
    </svg>
  );
}

export function ProfileLink({ author, children }: { author: string; children?: string }) {
  return (
    <Link href={`/u/${author}`} className="truncate py-1 font-semibold underline-offset-4 hover:underline">
      {children ?? author}
    </Link>
  );
}

// Whoever writes on the site: their profile and, next to it, their X account.
export function Signature({ handle, author }: { handle: string | null; author: string }) {
  return (
    <span className="inline-flex min-w-0 flex-wrap items-center gap-x-3">
      <ProfileLink author={author} />
      {handle && <CreatorLink handle={handle} author={author} />}
    </span>
  );
}

// Credit for whoever created the game or the idea: their X account if they've added it.
export function CreatorLink({ handle, author }: { handle: string | null; author: string }) {
  const { card } = useDictionary();
  if (!handle) return <ProfileLink author={author}>{format(card.by, { author })}</ProfileLink>;
  return (
    <a
      href={`https://x.com/${handle}`}
      rel="noopener nofollow ugc"
      aria-label={format(card.creatorX, { handle })}
      className="inline-flex min-w-0 items-center gap-1.5 py-1 font-semibold underline-offset-4 hover:underline"
    >
      <XIcon className="size-3.5 shrink-0" />
      <span className="truncate">@{handle}</span>
    </a>
  );
}
