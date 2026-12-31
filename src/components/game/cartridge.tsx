import Image from "next/image";
import { type ReactNode, useId } from "react";
import { GLYPH_COLOR, PAD_RADIUS, PADS } from "@/lib/brand";
import { Corners } from "@/components/brand/corners";

type CartridgeProps = { title: string; image: string; sizes: string; alt?: string; eager?: boolean };

// Relieve moldeado: cada trazo se dibuja dos veces, con luz y con sombra.
function Relief({ children }: { children: ReactNode }) {
  return (
    <>
      <g stroke="#ffffff" strokeOpacity="0.16" transform="translate(0 0.9)">
        {children}
      </g>
      <g stroke="#000000" strokeOpacity="0.5">
        {children}
      </g>
    </>
  );
}

function Screw({ x, y }: { x: number; y: number }) {
  return (
    <g transform={`translate(${x} ${y})`}>
      <circle r="4.6" fill="#1d1b22" />
      <circle r="3.4" fill="#8d8996" />
      <path stroke="#3a3741" strokeWidth="1.1" d="M-2.2-1.4 2.2 1.4M-1.4 2.2 1.4-2.2" />
    </g>
  );
}

const RIDGES = Array.from({ length: 9 }, (_, index) => 52 + index * 9);
const CONTACTS = Array.from({ length: 15 }, (_, index) => 31.5 + index * 9.3);

const GRIPS = [
  { x: 4.5, fill: "#ff6a3d" },
  { x: 186.5, fill: "#45c7ff" },
];

export function Cartridge({ title, image, sizes, alt = "", eager = false }: CartridgeProps) {
  // Cada cartucho necesita sus propios identificadores de degradado.
  const id = useId();
  const [body, rim, shine] = [`${id}-carcasa`, `${id}-filo`, `${id}-brillo`];
  return (
    <div className="cart">
      <svg aria-hidden viewBox="0 0 200 212" className="cart-body" fill="none" strokeWidth="1.3">
        <defs>
          <linearGradient id={body} x1="0" y1="0" x2="1" y2="1">
            <stop offset="0" stopColor="#5b5666" />
            <stop offset="0.45" stopColor="#3d3947" />
            <stop offset="1" stopColor="#28252e" />
          </linearGradient>
          <linearGradient id={rim} x1="0" y1="0" x2="1" y2="1">
            <stop offset="0.05" stopColor="#c6ff4d" />
            <stop offset="0.5" stopColor="#ff6a3d" />
            <stop offset="0.95" stopColor="#45c7ff" />
          </linearGradient>
          <linearGradient id={shine} x1="0" y1="0" x2="0" y2="1">
            <stop offset="0" stopColor="#ffffff" stopOpacity="0.75" />
            <stop offset="0.45" stopColor="#ffffff" stopOpacity="0" />
            <stop offset="1" stopColor="#000000" stopOpacity="0.3" />
          </linearGradient>
        </defs>
        {/* Placa y contactos, por detrás de la carcasa */}
        <path fill="#17161b" d="M24 178h152v32H24z" />
        <path stroke="#45c7ff" strokeOpacity="0.45" strokeWidth="0.7" d="M26 183h148" />
        {CONTACTS.map((x) => (
          <g key={x}>
            <path fill="#e8b85a" d={`M${x} 186h6.2v22h-6.2z`} />
            <path fill="#fff0c4" d={`M${x + 0.9} 186h1.5v22h-1.5z`} />
          </g>
        ))}
        {/* Carcasa con filo metálico de tres colores */}
        <path
          fill={`url(#${body})`}
          stroke={`url(#${rim})`}
          strokeWidth="1.8"
          strokeLinejoin="round"
          d="M10 2h180l8 8v162l-14 9v14h-8v-10H24v10h-8v-14l-14-9V10z"
        />
        <path stroke="#ffffff" strokeOpacity="0.22" d="M5.5 170V11.5L11.5 5.5h177l6 6" />
        {GRIPS.map(({ x, fill }) => (
          <g key={x}>
            <rect x={x} y="48" width="9" height="86" rx="3" fill={fill} />
            <rect x={x} y="48" width="9" height="86" rx="3" fill={`url(#${shine})`} fillOpacity="0.55" />
          </g>
        ))}
        <Relief>
          {RIDGES.map((y) => (
            <path key={y} d={`M6 ${y}h6M188 ${y}h6`} strokeWidth="2.4" />
          ))}
          <path d="M100 172l-7-8h14z" />
        </Relief>
        {/* Botonera con los pads del logo */}
        <rect x="52" y="8.5" width="96" height="20" rx="6" fill="#17161b" />
        <path stroke="#ffffff" strokeOpacity="0.18" d="M57 28.9h86" />
        {PADS.map((pad, index) => (
          <g key={pad.id} transform={`translate(${57 + index * 22.6} 11.3)`}>
            <rect width="18" height="14.4" rx="3.4" fill={pad.fill} />
            <rect width="18" height="14.4" rx="3.4" fill={`url(#${shine})`} fillOpacity="0.6" />
            {pad.glyph && <path fill={GLYPH_COLOR} transform="translate(1.1 -0.8) scale(0.66)" d={pad.glyph} />}
          </g>
        ))}
        <Screw x={30} y={18} />
        <Screw x={170} y={18} />
        {/* Hueco donde va pegada la etiqueta */}
        <rect x="19" y="33" width="162" height="126" rx="5" fill="#17161b" stroke={`url(#${rim})`} strokeWidth="1.2" />
        <path stroke="#ffffff" strokeOpacity="0.14" d="M22 159.6h156" />
      </svg>
      <div className="cart-label">
        <div className="relative min-h-0 flex-1">
          <Image src={image} alt={alt} fill loading={eager ? "eager" : "lazy"} sizes={sizes} className="object-cover" />
        </div>
        <div className="cart-stripe" />
        <p aria-hidden className="cart-title">
          <span className="truncate">{title}</span>
        </p>
        <span className="sheen" />
      </div>
    </div>
  );
}

// Bandeja de la caja, con el hueco forrado del cartucho, sus pestañas y el isotipo en relieve.
export function Tray({ children, footer }: { children: ReactNode; footer?: ReactNode }) {
  return (
    <div className="tray">
      <div className="tray-well">
        <span className="tray-clip left-0" />
        <span className="tray-clip right-0" />
        {children}
      </div>
      <div className="tray-foot">
        {footer ?? (
          <svg aria-hidden viewBox="-1 -1 52 53" className="h-full" fill="none" strokeWidth="1.6">
            <Relief>
              {PADS.map((pad) => (
                <rect key={pad.id} x={pad.x} y={pad.y} width="24" height="24" rx={PAD_RADIUS} />
              ))}
            </Relief>
          </svg>
        )}
      </div>
      <Corners />
    </div>
  );
}

// Interior de la tapa: librillo grapado, con cinta de seda y sujeto por cuatro pestañas.
export function Booklet({ children }: { children: ReactNode }) {
  return (
    <div className="shell shell-inside">
      <div className="booklet">
        {children}
        <span className="ribbon" />
        <span className="staple top-[24%]" />
        <span className="staple top-[70%]" />
      </div>
      <span className="booklet-clip top-[14%] left-0" />
      <span className="booklet-clip bottom-[14%] left-0" />
      <span className="booklet-clip top-[14%] right-0" />
      <span className="booklet-clip right-0 bottom-[14%]" />
      <Corners />
    </div>
  );
}
