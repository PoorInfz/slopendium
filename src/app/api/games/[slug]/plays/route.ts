import { createHash } from "node:crypto";
import { getCurrentUser } from "@/lib/auth/session";
import { getEnv } from "@/lib/env";
import { clientIp, rateLimit } from "@/lib/rate-limit";
import { getPublishedGame } from "@/server/game-queries";
import { recordPlay } from "@/server/plays";

const REPEAT_MINUTES = 30;

// Cuenta una partida al pulsar "Jugar ahora". La misma persona suma como mucho
// una cada media hora por juego, para que recargar no infle el número. Quien no
// ha entrado se distingue por IP y navegador, resumidos en un hash que caduca.
export async function POST(request: Request, context: RouteContext<"/api/games/[slug]/plays">) {
  if (request.headers.get("origin") !== new URL(getEnv().APP_URL).origin) return new Response(null, { status: 403 });
  const game = await getPublishedGame((await context.params).slug);
  if (!game?.demoUrl) return new Response(null, { status: 404 });

  const ip = await clientIp();
  const user = await getCurrentUser();
  const visitor = user?.id ?? `${ip}|${request.headers.get("user-agent") ?? ""}`;
  const hash = createHash("sha256").update(`${game.id}|${visitor}`).digest("base64url");

  // El segundo límite frena a quien cambie de navegador para sumar partidas.
  const isNew = (await rateLimit(`play:${hash}`, 1, REPEAT_MINUTES)).allowed;
  if (isNew && (await rateLimit(`plays:${ip}`, 60, 60)).allowed) await recordPlay(game.id, user?.id);
  return new Response(null, { status: 204 });
}
