import type { CurrentUser } from "@/lib/auth/session";
import type { GameView } from "@/lib/validation/community";
import type { Game } from "@/server/game-queries";

export type TabProps = { game: Game; viewer: CurrentUser | null; view: GameView };
export const EXTERNAL = { rel: "noopener nofollow ugc" };
