import { useDictionary } from "#dictionary";
import { CLOSED_SOURCE, type License } from "@/lib/catalog";

const STARBURST = `polygon(${Array.from({ length: 48 }, (_, index) => {
  const radius = index % 2 === 0 ? 50 : 45.5;
  const angle = (index / 48) * Math.PI * 2;
  return `${(50 + Math.cos(angle) * radius).toFixed(1)}% ${(50 + Math.sin(angle) * radius).toFixed(1)}%`;
}).join(", ")})`;

// Sello de la carátula. Si el juego es de código abierto, centro lima y borde de
// lámina holográfica con los colores del logo; si es cerrado, oscuro y plateado.
export function LicenseSeal({ code }: { code: License }) {
  const words = useDictionary().license[code].split(" ");
  const longest = Math.max(...words.map((word) => word.length));
  const size = Math.min(21, 86 / longest, 52 / words.length);
  const isOpen = code !== CLOSED_SOURCE;
  return (
    <div aria-hidden className="cover-seal">
      <div className={`foil size-full ${isOpen ? "" : "foil-silver"}`} style={{ clipPath: STARBURST }} />
      <svg viewBox="0 0 100 100" className="absolute inset-0">
        <circle cx="50" cy="50" r="35" fill={isOpen ? "#c6ff4d" : "#232128"} />
        <circle cx="50" cy="50" r="35" fill="none" stroke="#121114" strokeOpacity="0.55" strokeWidth="1.2" />
        <circle
          cx="50"
          cy="50"
          r="31.5"
          fill="none"
          stroke={isOpen ? "#121114" : "#a5a0ad"}
          strokeWidth="0.9"
          strokeDasharray="1.6 1.6"
        />
        <text
          textAnchor="middle"
          fontSize={size}
          fontWeight="700"
          fill={isOpen ? "#121114" : "#f5f3ee"}
          className="font-mono"
        >
          {words.map((word, index) => (
            <tspan key={word} x="50" y={50 + size * 0.34 + (index - (words.length - 1) / 2) * size * 1.02}>
              {word}
            </tspan>
          ))}
        </text>
      </svg>
    </div>
  );
}
