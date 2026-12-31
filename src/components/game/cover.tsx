import { useDictionary } from "#dictionary";
import Image from "next/image";
import type { ReactNode } from "react";
import { LogoMark } from "@/components/brand/logo";
import { type CryptoInfo, cryptoRisk } from "@/lib/crypto";
import type { GameCardData } from "@/server/game-queries";
import { Corners } from "@/components/brand/corners";
import { LicenseSeal } from "./license-seal";
import { NetworkLogo } from "./network-logo";

export type BoxGame = Pick<
  GameCardData,
  "title" | "thumbnailUrl" | "creatorX" | "author" | "genre" | "engine" | "platforms" | "status" | "licenseCode"
> &
  CryptoInfo;

type CoverProps = { game: BoxGame; title?: ReactNode; sizes: string; priority?: boolean };

// Tapa de la caja: carátula impresa bajo una funda de plástico. Las medidas van
// en cqi, así que escala entera con el ancho de la caja.
export function Cover({ game, title = game.title, sizes, priority = false }: CoverProps) {
  const dictionary = useDictionary();
  const risk = cryptoRisk(game);
  return (
    <div className="shell">
      <div className="cover">
        <div className="cover-band">
          <LogoMark className="h-[62%]" />
          <span>{dictionary.engine[game.engine]}</span>
          <span className="ml-auto truncate">{dictionary.gameStatus[game.status]}</span>
        </div>
        <div className="cover-art">
          <Image
            src={game.thumbnailUrl}
            alt=""
            fill
            loading={priority ? "eager" : "lazy"}
            sizes={sizes}
            className="object-cover"
          />
          {risk && (
            <span className={`cover-crypto crypto-${risk.level.toLowerCase()}`}>
              <NetworkLogo network={game.cryptoNetwork} className="cover-network" />
              {dictionary.crypto.badges[risk.level]}
            </span>
          )}
          <LicenseSeal code={game.licenseCode} />
        </div>
        <div className="cart-stripe" />
        <div className="cover-title">
          <div className="line-clamp-2 text-balance">{title}</div>
        </div>
        <div className="cover-foot">
          <span className="truncate">{game.creatorX ? `@${game.creatorX}` : game.author}</span>
          <span className="shrink-0">{dictionary.genre[game.genre[0] ?? "other"]}</span>
        </div>
        <div className="cover-platforms">{game.platforms.map((code) => dictionary.platform[code]).join(" / ")}</div>
      </div>
      <div className="shell-gloss" />
      <div className="shell-notch" />
      <Corners />
    </div>
  );
}

export function Spine({ title }: { title: string }) {
  return (
    <div className="spine">
      <div className="spine-paper">
        <LogoMark className="w-[62%] shrink-0" />
        <span className="spine-title">{title}</span>
        <span className="spine-pads">
          <span className="metal-play" />
          <span className="metal-rec" />
          <span className="metal-plus" />
        </span>
      </div>
    </div>
  );
}
