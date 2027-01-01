"use client";

import { PadGlyph } from "@/components/brand/logo";
import { useDictionary } from "#dictionary";

// sendBeacon finishes sending even if the page changes, so counting the play doesn't delay
// opening the game.
export function PlayButton({ slug, url }: { slug: string; url: string }) {
  const { game, community } = useDictionary();
  const countPlay = () => {
    navigator.sendBeacon(`/api/games/${slug}/plays`);
  };
  return (
    <a
      href={url}
      target="_blank"
      rel="noopener nofollow ugc"
      aria-label={community.playNew}
      onClick={countPlay}
      onAuxClick={(event) => {
        if (event.button === 1) countPlay();
      }}
      className="btn btn-play"
    >
      <PadGlyph id="play" className="size-3.5" />
      {game.play}
    </a>
  );
}
