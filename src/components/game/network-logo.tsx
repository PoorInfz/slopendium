import Image, { type StaticImageData } from "next/image";
import type { CryptoNetwork } from "@/lib/catalog";
import arbitrum from "./networks/arbitrum.svg";
import avalanche from "./networks/avalanche.svg";
import base from "./networks/base.svg";
import bitcoin from "./networks/bitcoin.svg";
import bnb from "./networks/bnb.svg";
import ethereum from "./networks/ethereum.svg";
import near from "./networks/near.svg";
import polygon from "./networks/polygon.svg";
import solana from "./networks/solana.svg";
import sui from "./networks/sui.svg";
import ton from "./networks/ton.svg";

// Official logos, from web3icons (see networks/LICENSE). They only identify the network.
const LOGOS: Record<Exclude<CryptoNetwork, "other">, StaticImageData> = {
  solana,
  near,
  ethereum,
  base,
  arbitrum,
  polygon,
  bnb,
  avalanche,
  ton,
  sui,
  bitcoin,
};

type NetworkLogoProps = { network: CryptoNetwork | null; className: string; alt?: string };

export function NetworkLogo({ network, className, alt = "" }: NetworkLogoProps) {
  if (!network || network === "other") return null;
  return <Image src={LOGOS[network]} alt={alt} unoptimized className={`shrink-0 ${className}`} />;
}
