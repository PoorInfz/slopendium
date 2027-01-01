"use client";

import { PadGlyph } from "@/components/brand/logo";
import { robloxPlaceId } from "@/lib/roblox";
import { useDictionary } from "#dictionary";

// sendBeacon finishes sending even if the page changes, so counting the play doesn't delay
// opening the game.
export function PlayButton({ slug, url }: { slug: string; url: string }) {
  const { game, community, roblox } = useDictionary();
  const isRoblox = robloxPlaceId(url) !== null;
  const countPlay = () => {
    navigator.sendBeacon(`/api/games/${slug}/plays`);
  };
  return (
    <a
      href={url}
      target="_blank"
      rel="noopener nofollow ugc"
      aria-label={isRoblox ? roblox.playNew : community.playNew}
      onClick={countPlay}
      onAuxClick={(event) => {
        if (event.button === 1) countPlay();
      }}
      className="btn btn-play"
    >
      <PadGlyph id="play" className="size-3.5" />
      {isRoblox ? roblox.play : game.play}
    </a>
  );
}
