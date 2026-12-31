"use client";

import { Bookmark, ChevronUp } from "lucide-react";
import Link from "next/link";
import { type ReactNode, useOptimistic, useState, useTransition } from "react";
import { useDictionary } from "#dictionary";
import { toggleFavoriteAction, toggleUpvoteAction } from "@/server/community-actions";
import type { ActionResult } from "@/server/action-kit";

type ToggleProps = {
  active: boolean;
  count?: number;
  labels: { on: string; off: string };
  icon: ReactNode;
  loginHref: string | null;
  action: () => Promise<ActionResult>;
};

function Toggle({ active, count, labels, icon, loginHref, action }: ToggleProps) {
  const { errors } = useDictionary();
  const [optimistic, flip] = useOptimistic({ active, count }, (state) => ({
    active: !state.active,
    count: state.count === undefined ? undefined : state.count + (state.active ? -1 : 1),
  }));
  const [problem, setProblem] = useState<string | null>(null);
  const [pending, startTransition] = useTransition();

  const content = (
    <>
      {icon}
      {optimistic.active ? labels.on : labels.off}
      {optimistic.count !== undefined && <span className="font-mono">{optimistic.count}</span>}
    </>
  );
  if (loginHref) {
    return (
      <Link href={loginHref} className="btn">
        {content}
      </Link>
    );
  }
  return (
    <span className="relative">
      <button
        type="button"
        aria-pressed={optimistic.active}
        className="btn btn-toggle"
        onClick={() => {
          if (pending) return;
          setProblem(null);
          startTransition(async () => {
            flip(undefined);
            const result = await action().catch((): ActionResult => ({ ok: false, message: errors.saveFailed }));
            if (!result.ok) setProblem(result.message);
          });
        }}
      >
        {content}
      </button>
      {problem && (
        <span role="alert" className="notice notice-alert absolute top-full left-0 z-10 mt-2 w-64 text-sm">
          {problem}
        </span>
      )}
    </span>
  );
}

type VoteButtonProps = Pick<ToggleProps, "active" | "count" | "loginHref" | "action">;

export function VoteButton(props: VoteButtonProps) {
  const { community } = useDictionary();
  return (
    <Toggle
      {...props}
      labels={{ on: community.upvoted, off: community.upvote }}
      icon={<ChevronUp aria-hidden size={19} strokeWidth={3} />}
    />
  );
}

type MarkButtonsProps = { slug: string; upvotes: number; upvoted: boolean; saved: boolean; loginHref: string | null };

export function MarkButtons({ slug, upvotes, upvoted, saved, loginHref }: MarkButtonsProps) {
  const { community } = useDictionary();
  return (
    <>
      <VoteButton active={upvoted} count={upvotes} loginHref={loginHref} action={() => toggleUpvoteAction(slug)} />
      <Toggle
        active={saved}
        labels={{ on: community.saved, off: community.save }}
        icon={<Bookmark aria-hidden size={17} fill={saved ? "currentColor" : "none"} />}
        loginHref={loginHref}
        action={() => toggleFavoriteAction(slug)}
      />
    </>
  );
}
