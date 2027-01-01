export type SteamStats = {
  // Empty until the game comes out.
  playing: number | null;
  reviews: number;
  // Percentage of reviews that are positive. Empty if there are none.
  positive: number | null;
  comingSoon: boolean;
  // Day it comes out, if it isn't out yet and Steam gives an exact date.
  releaseDate: string | null;
  // Latest news its creators posted. It's how they announce updates.
  lastActivityAt: string | null;
};

export const STEAM_GAMES = "https://store.steampowered.com/app/";

const PATHS: Record<string, RegExp> = {
  "store.steampowered.com": /^\/(?:agecheck\/)?app\/(\d{1,10})(?:\/|$)/i,
  "steamcommunity.com": /^\/app\/(\d{1,10})(?:\/|$)/i,
  "s.team": /^\/a\/(\d{1,10})(?:\/|$)/i,
};

// Number that identifies a game on Steam, or null if the address isn't a game's.
export function steamAppId(address: string | null): string | null {
  if (!address || !URL.canParse(address)) return null;
  const { hostname, pathname } = new URL(address);
  return PATHS[hostname]?.exec(pathname)?.[1] ?? null;
}

// The same game is always saved with the same address, without its name or tracking.
export function cleanSteamUrl(address: string | null): string | null {
  const appId = steamAppId(address);
  return appId ? STEAM_GAMES + appId : address;
}
