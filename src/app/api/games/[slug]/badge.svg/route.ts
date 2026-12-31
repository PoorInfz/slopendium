import { GLYPH_COLOR, logoDataUri, PADS } from "@/lib/brand";
import { getEnv } from "@/lib/env";
import { formatScore } from "@/lib/dates";
import { DEFAULT_LOCALE } from "@/lib/locales";
import { getPublishedGame } from "@/server/game-queries";

const ESCAPES: Record<string, string> = { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" };
const escapeXml = (text: string) =>
  // Los caracteres de control no son válidos en XML y romperían la imagen.
  text.replace(/\p{Cc}/gu, "").replace(/[&<>"']/g, (character) => ESCAPES[character] ?? "");

const shorten = (text: string, max: number) => {
  const characters = [...text];
  return characters.length > max ? `${characters.slice(0, max - 1).join("")}…` : text;
};

// El SVG se muestra en otras webs con la fuente que haya: textLength fija el
// ancho calculado para que el texto no se salga nunca.
const CHARACTER_WIDTH = 7.2;

export async function GET(_request: Request, context: RouteContext<"/api/games/[slug]/badge.svg">) {
  const game = await getPublishedGame((await context.params).slug);
  if (!game) return new Response(null, { status: 404 });

  const rating = formatScore(game.avgRating, DEFAULT_LOCALE);
  const brand = shorten(getEnv().APP_NAME, 24);
  const label = shorten(game.title, 32) + (game.ratingsCount > 0 ? ` ★ ${rating}` : "");
  const brandWidth = Math.round([...brand].length * CHARACTER_WIDTH);
  const labelWidth = Math.round([...label].length * CHARACTER_WIDTH);
  const split = brandWidth + 42;
  const width = split + labelWidth + 38;
  const name = escapeXml(`${brand}: ${label}`);

  const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="${width}" height="28" viewBox="0 0 ${width} 28" role="img" aria-label="${name}">
<title>${name}</title>
<clipPath id="r"><rect width="${width}" height="28" rx="6"/></clipPath>
<g clip-path="url(#r)"><path fill="#121114" d="M0 0h${split}v28H0z"/><path fill="${PADS[0].fill}" d="M${split} 0h${width - split}v28H${split}z"/></g>
<image href="${logoDataUri()}" x="9" y="6" width="16" height="16"/>
<path fill="${GLYPH_COLOR}" transform="translate(${split + 2} 2)" d="${PADS[0].glyph}"/>
<g font-family="Verdana,DejaVu Sans,sans-serif" font-size="12" font-weight="bold">
<text x="33" y="18.5" fill="#F5F3EE" textLength="${brandWidth}" lengthAdjust="spacingAndGlyphs">${escapeXml(brand)}</text>
<text x="${split + 26}" y="18.5" fill="#121114" textLength="${labelWidth}" lengthAdjust="spacingAndGlyphs">${escapeXml(label)}</text>
</g>
</svg>`;

  return new Response(svg, {
    headers: {
      "Content-Type": "image/svg+xml; charset=utf-8",
      "Cache-Control": "public, max-age=600, s-maxage=600",
      "Content-Security-Policy": "default-src 'none'; img-src data:; style-src 'unsafe-inline'",
      "Cross-Origin-Resource-Policy": "cross-origin",
    },
  });
}
