import { GLYPH_COLOR, LOGO_SIZE, PAD_RADIUS, PADS } from "@/lib/brand";

export function LogoMark({ className }: { className?: string }) {
  return (
    <svg aria-hidden viewBox={`0 0 ${LOGO_SIZE} ${LOGO_SIZE}`} className={className}>
      {PADS.map((pad) => (
        <g key={pad.id} transform={`translate(${pad.x} ${pad.y})`}>
          <rect width="24" height="24" rx={PAD_RADIUS} fill={pad.fill} />
          {pad.glyph && <path fill={GLYPH_COLOR} d={pad.glyph} />}
        </g>
      ))}
    </svg>
  );
}

export function PadGlyph({ id, className }: { id: (typeof PADS)[number]["id"]; className?: string }) {
  return (
    <svg aria-hidden viewBox="6 6 12 12" className={className}>
      <path fill="currentColor" d={PADS.find((pad) => pad.id === id)?.glyph} />
    </svg>
  );
}
