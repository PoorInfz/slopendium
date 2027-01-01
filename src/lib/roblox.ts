export type RobloxStats = {
  playing: number;
  visits: number;
  // Percentage of votes that are likes. Empty if nobody has voted.
  liked: number | null;
  lastActivityAt: string;
};

// Number that identifies a game on Roblox, or null if the address isn't a game's. Share
// links don't include it.
export function robloxPlaceId(address: string | null): string | null {
  if (!address || !URL.canParse(address)) return null;
  const { hostname, pathname, searchParams } = new URL(address);
  if (hostname !== "roblox.com" && !hostname.endsWith(".roblox.com")) return null;
  const inPath = /^\/(?:[a-z]{2}(?:-[a-z]{2})?\/)?games\/(\d{1,19})(?:\/|$)/i.exec(pathname)?.[1];
  const inQuery = /^\/games\/start\/?$/i.test(pathname) ? searchParams.get("placeId") : null;
  return inPath ?? (inQuery && /^\d{1,19}$/.test(inQuery) ? inQuery : null);
}

export const ROBLOX_GAMES = "https://www.roblox.com/games/";

// The same game is always saved with the same address, without private server codes or
// tracking.
export function cleanGameUrl(address: string | null): string | null {
  const placeId = robloxPlaceId(address);
  return placeId ? ROBLOX_GAMES + placeId : address;
}
