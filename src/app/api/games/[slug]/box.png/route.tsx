import { BoxArt, boxSize } from "@/lib/box-art";
import { PADS } from "@/lib/brand";
import { getEnv } from "@/lib/env";
import { OgBrand, renderOg } from "@/lib/og";
import { type Game, getPublishedGame } from "@/server/game-queries";

// Vertical, 4:5: es lo que más sitio ocupa en el móvil sin que X lo recorte.
const SIZE = { width: 1080, height: 1350 };
const BOX_WIDTH = 720;
// Altura a la que empieza la balda y donde apoya la caja.
const SHELF_TOP = 960;
const SHELF_EDGE = 1142;
const BOX_BOTTOM = 1098;

// Dibujarla cuesta unos segundos de procesador: se guardan las últimas, unos
// 800 KB cada una. Se guarda la promesa para que dos visitas a la vez compartan
// el mismo dibujo, y al editar el juego cambia la clave.
const MAX_IMAGES = 30;
const images = new Map<string, Promise<ArrayBuffer>>();

function getImage(game: Game): Promise<ArrayBuffer> {
  const key = `${game.id} ${game.updatedAt.getTime()}`;
  const image = images.get(key) ?? drawBox(game).then((response) => response.arrayBuffer());
  // Al volver a ponerla queda la última: la primera es siempre la menos usada.
  images.delete(key);
  images.set(key, image);
  image.catch(() => images.delete(key));
  const oldest = images.keys().next().value;
  if (images.size > MAX_IMAGES && oldest) images.delete(oldest);
  return image;
}

export async function GET(_request: Request, context: RouteContext<"/api/games/[slug]/box.png">) {
  const game = await getPublishedGame((await context.params).slug);
  if (!game) return new Response(null, { status: 404 });
  return new Response(await getImage(game), {
    headers: { "Content-Type": "image/png", "Cache-Control": "public, max-age=3600" },
  });
}

// La caja del juego sobre una balda, para compartirla.
async function drawBox(game: Game) {
  const box = boxSize(BOX_WIDTH);

  return renderOg(
    <div
      style={{
        display: "flex",
        position: "relative",
        width: SIZE.width,
        height: SIZE.height,
        background: "radial-gradient(circle at 55% 38%, #46405a 0%, #221f29 48%, #131216 82%)",
      }}
    >
      <div
        style={{
          position: "absolute",
          top: SHELF_TOP,
          left: 0,
          width: SIZE.width,
          height: SHELF_EDGE - SHELF_TOP,
          background: "linear-gradient(#17151b, #34303d)",
        }}
      />
      <svg width={SIZE.width} height={SIZE.height} style={{ position: "absolute", top: 0, left: 0 }}>
        <defs>
          <radialGradient id="shadow">
            <stop offset="0.35" stopColor="#000000" stopOpacity="0.75" />
            <stop offset="1" stopColor="#000000" stopOpacity="0" />
          </radialGradient>
        </defs>
        <ellipse cx="560" cy={BOX_BOTTOM - 34} rx="500" ry="72" fill="url(#shadow)" />
      </svg>
      <div
        style={{
          display: "flex",
          position: "absolute",
          top: BOX_BOTTOM - box.height,
          left: (SIZE.width - box.width) / 2,
        }}
      >
        {await BoxArt({ game, width: BOX_WIDTH })}
      </div>
      <div
        style={{
          display: "flex",
          flexDirection: "column",
          position: "absolute",
          top: SHELF_EDGE,
          left: 0,
          width: SIZE.width,
          height: SIZE.height - SHELF_EDGE,
          background: "linear-gradient(#232028, #151318)",
        }}
      >
        <div style={{ display: "flex", height: 12 }}>
          {PADS.filter((pad) => pad.glyph).map((pad) => (
            <div key={pad.id} style={{ flex: 1, background: pad.fill }} />
          ))}
        </div>
        <div
          style={{
            display: "flex",
            flex: 1,
            alignItems: "center",
            justifyContent: "space-between",
            padding: "0 72px",
          }}
        >
          <OgBrand size={66} />
          <span style={{ fontSize: 36, color: "#c9c4cf" }}>{new URL(getEnv().APP_URL).host}</span>
        </div>
      </div>
    </div>,
    SIZE,
  );
}
