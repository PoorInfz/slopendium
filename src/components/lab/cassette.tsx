import { useDictionary } from "#dictionary";
import { useId } from "react";
import type { ProposalCardData } from "@/server/proposal-queries";

export type CassetteData = Pick<ProposalCardData, "title" | "author" | "authorX" | "genre">;

const TEETH = [0, 60, 120, 180, 240, 300];
const REELS = [97, 203];

// Una idea es una maqueta grabada en casete, igual que un juego terminado es un
// cartucho en su caja. Las bobinas giran al pasar por encima.
export function Cassette({ proposal }: { proposal: CassetteData }) {
  const { genre } = useDictionary();
  const id = useId();
  const [body, rim] = [`${id}-carcasa`, `${id}-filo`];
  return (
    <div className="tape">
      <svg aria-hidden viewBox="0 0 300 190" className="absolute inset-0" fill="none">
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
        <rect
          x="1.5"
          y="1.5"
          width="297"
          height="187"
          rx="13"
          fill={`url(#${body})`}
          stroke={`url(#${rim})`}
          strokeWidth="2.4"
        />
        <path stroke="#ffffff" strokeOpacity="0.2" d="M8 176V16q0-8 8-8h268q8 0 8 8" />
        {/* Etiqueta */}
        <rect x="19" y="16" width="262" height="124" rx="7" fill="#f6f3ec" />
        <path fill="#ff6a3d" d="M19 72h262v44H19z" />
        <path fill="#c6ff4d" d="M19 116h262v6H19z" />
        <path fill="#45c7ff" d="M19 122h262v6H19z" />
        {/* Ventana con las dos bobinas */}
        <rect
          x="66"
          y="66"
          width="168"
          height="54"
          rx="27"
          fill="#17161b"
          stroke="#000"
          strokeOpacity="0.5"
          strokeWidth="1.5"
        />
        <path fill="#5a2a1c" d="M97 71a22 22 0 1 0 .1 0zM203 82a11 11 0 1 0 .1 0z" opacity="0.9" />
        <rect x="124" y="79" width="52" height="28" rx="4" fill="#0c0b0e" stroke="#ffffff" strokeOpacity="0.14" />
        {REELS.map((x) => (
          <g key={x} transform={`translate(${x} 93)`}>
            <g className="reel">
              <circle r="14" fill="#f5f3ee" />
              <circle r="8.5" fill="#17161b" />
              {TEETH.map((angle) => (
                <path key={angle} fill="#f5f3ee" d="M-1.5-9.5h3v4h-3z" transform={`rotate(${angle})`} />
              ))}
            </g>
          </g>
        ))}
        {/* Trapecio inferior y tornillos */}
        <path fill="#1d1b22" stroke="#ffffff" strokeOpacity="0.16" d="M72 188l10-36h136l10 36" />
        {[104, 196].map((x) => (
          <circle key={x} cx={x} cy="173" r="5" fill="#0c0b0e" />
        ))}
        {[
          [11.5, 12],
          [288.5, 12],
          [11.5, 178],
          [288.5, 178],
        ].map(([x, y]) => (
          <circle key={`${x}-${y}`} cx={x} cy={y} r="3.2" fill="#8d8996" stroke="#1d1b22" />
        ))}
      </svg>
      <p aria-hidden className="tape-title">
        {proposal.title}
      </p>
      <p aria-hidden className="tape-foot">
        <span className="truncate">{proposal.authorX ? `@${proposal.authorX}` : proposal.author}</span>
        <span className="shrink-0">{genre[proposal.genre[0] ?? "other"]}</span>
      </p>
    </div>
  );
}
