import { useDictionary } from "#dictionary";
import { Fragment, useId } from "react";
import { format } from "@/lib/format";

const BLOCKS = 15;

type MemoryCardProps = {
  username: string;
  avatarUrl: string | null;
  games: number;
  ideas: number;
  teams: number;
};

// A profile is a memory card: each used block is something that person has made here. Games
// in lime, ideas in coral, teams in cyan.
export function MemoryCard({ username, avatarUrl, games, ideas, teams }: MemoryCardProps) {
  const { profile } = useDictionary();
  const id = useId();
  const [body, rim] = [`${id}-shell`, `${id}-rim`];
  const blocks = [
    ...Array<string>(games).fill("var(--play)"),
    ...Array<string>(ideas).fill("var(--lab)"),
    ...Array<string>(teams).fill("var(--crew)"),
  ].slice(0, BLOCKS);
  return (
    <div role="img" aria-label={format(profile.card, { games, ideas, teams })} className="memcard">
      <svg aria-hidden viewBox="0 0 240 300" className="absolute inset-0" fill="none">
        <defs>
          <linearGradient id={body} x1="0" y1="0" x2="1" y2="1">
            <stop offset="0" stopColor="#5b5666" />
            <stop offset="0.45" stopColor="#3a3643" />
            <stop offset="1" stopColor="#242129" />
          </linearGradient>
          <linearGradient id={rim} x1="0" y1="0" x2="1" y2="1">
            <stop offset="0.05" stopColor="#c6ff4d" />
            <stop offset="0.5" stopColor="#ff6a3d" />
            <stop offset="0.95" stopColor="#45c7ff" />
          </linearGradient>
        </defs>
        {/* Cut corner, like cards that only fit one way round */}
        <path
          fill={`url(#${body})`}
          stroke={`url(#${rim})`}
          strokeWidth="2.4"
          d="M16 1.5h170q6 0 10 4l38 38q4.500 4 4.500 10v229q0 16-16 16H16q-14.500 0-14.500-16V17.500q0-16 14.500-16z"
        />
        <path stroke="#ffffff" strokeOpacity="0.2" d="M8 282V18q0-9 9-9h168" />
        {/* Grip grooves */}
        {[14, 21, 28].map((y) => (
          <path key={y} stroke="#0c0b0e" strokeWidth="3" strokeLinecap="round" d={`M70 ${y}h84`} />
        ))}
        <rect x="18" y="42" width="204" height="120" rx="8" fill="#f6f3ec" />
        <path fill="#c6ff4d" d="M18 128h68v7H18z" />
        <path fill="#ff6a3d" d="M86 128h68v7H86z" />
        <path fill="#45c7ff" d="M154 128h68v7h-68z" />
        <rect x="18" y="174" width="204" height="110" rx="8" fill="#0c0f08" stroke="#000" />
      </svg>
      <div aria-hidden className="memcard-face">
        {avatarUrl ? (
          // The photo comes from GitHub or GitLab: next/image would need every domain allowed.
          // eslint-disable-next-line @next/next/no-img-element
          <img src={avatarUrl} alt="" referrerPolicy="no-referrer" />
        ) : (
          <span>{username.slice(0, 2)}</span>
        )}
      </div>
      <p aria-hidden className="memcard-name">
        {/* A long name breaks at its hyphens, not in the middle of a word. */}
        <span>
          {username.split(/(?<=[_-])/).map((part, index) => (
            <Fragment key={index}>
              {part}
              <wbr />
            </Fragment>
          ))}
        </span>
      </p>
      <div aria-hidden className="memcard-blocks">
        {Array.from({ length: BLOCKS }, (_, index) => (
          <span key={index} style={{ background: blocks[index] }} data-used={index < blocks.length} />
        ))}
      </div>
    </div>
  );
}
