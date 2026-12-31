// Isotipo de Slopendium: una mesa de cuatro pads. Es la única definición del
// dibujo; la usan la cabecera, las cajas y las tarjetas OpenGraph.
// src/app/icon.svg es la misma imagen, guardada con `npm run brand:icon`.
export const PADS = [
  { id: "play", x: 0, y: 0, fill: "#C6FF4D", glyph: "M9 7.5v9l7.5-4.5z" },
  { id: "rec", x: 26, y: 0, fill: "#FF6A3D", glyph: "M12 7.75a4.25 4.25 0 1 0 0 8.5a4.25 4.25 0 1 0 0-8.5z" },
  { id: "empty", x: 0, y: 26, fill: "#2E2C35", glyph: "" },
  { id: "plus", x: 26, y: 26, fill: "#45C7FF", glyph: "M10.6 7h2.8v3.6H17v2.8h-3.6V17h-2.8v-3.6H7v-2.8h3.6z" },
] as const;

export const LOGO_SIZE = 50;
export const PAD_RADIUS = 6;
export const GLYPH_COLOR = "#121114";

export function logoSvg(): string {
  const pads = PADS.map(
    ({ x, y, fill, glyph }) =>
      `<g transform="translate(${x} ${y})"><rect width="24" height="24" rx="${PAD_RADIUS}" fill="${fill}"/>` +
      `${glyph && `<path fill="${GLYPH_COLOR}" d="${glyph}"/>`}</g>`,
  ).join("");
  return `<svg xmlns="http://www.w3.org/2000/svg" width="${LOGO_SIZE}" height="${LOGO_SIZE}" viewBox="0 0 ${LOGO_SIZE} ${LOGO_SIZE}">${pads}</svg>`;
}

export const logoDataUri = () => `data:image/svg+xml;base64,${Buffer.from(logoSvg()).toString("base64")}`;
