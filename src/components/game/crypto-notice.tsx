import { useDictionary } from "#dictionary";
import { TriangleAlert } from "lucide-react";
import type { ReactNode } from "react";
import { NetworkLogo } from "@/components/game/network-logo";
import { EXTERNAL } from "@/components/game/tabs/tab-props";
import { type CryptoInfo, cryptoRisk } from "@/lib/crypto";
import { format } from "@/lib/format";

type CryptoNoticeProps = {
  game: CryptoInfo & {
    cryptoToken: string | null;
    cryptoPurpose: string | null;
  };
  // The site's name, to make clear it doesn't endorse what was declared.
  app: string;
  heading?: ReactNode;
};

// What you need to know before playing a game that uses crypto. It goes above the play
// buttons, and in the preview of whoever uploads it.
export function CryptoNotice({ game, app, heading }: CryptoNoticeProps) {
  const { crypto: text } = useDictionary();
  const risk = cryptoRisk(game);
  if (!risk || game.crypto === "NONE") return null;

  const facts = [
    game.cryptoNetwork && text.networks[game.cryptoNetwork],
    game.cryptoToken && `$${game.cryptoToken}`,
    text.wallet[game.crypto],
  ].filter(Boolean);
  const links = [
    { url: game.cryptoContractUrl, label: text.contract },
    { url: game.cryptoAuditUrl, label: text.audit },
  ].filter((link) => link.url);

  return (
    <section aria-labelledby="crypto-title" className={`crypto-notice crypto-${risk.level.toLowerCase()}`}>
      <div className="flex flex-wrap items-center gap-x-4 gap-y-2">
        {heading ?? (
          <h2 id="crypto-title" className="text-2xl">
            {text.title}
          </h2>
        )}
        <span className="crypto-level">
          <TriangleAlert aria-hidden size={16} strokeWidth={2.5} />
          {text.levels[risk.level]}
        </span>
      </div>
      <p className="mt-3 flex items-center gap-3 font-semibold">
        <NetworkLogo network={game.cryptoNetwork} className="size-9 rounded-lg" />
        {facts.join(" / ")}
      </p>
      {game.cryptoPurpose && <p className="mt-1 max-w-prose [overflow-wrap:anywhere]">{game.cryptoPurpose}</p>}

      {risk.reasons.length > 0 ? (
        <ul className="mt-4 grid list-disc gap-1.5 pl-5">
          {risk.reasons.map((reason) => (
            <li key={reason}>{text.reasons[reason]}</li>
          ))}
        </ul>
      ) : (
        <p className="mt-4">{game.cryptoRealValue ? text.noReasons : text.testNetwork}</p>
      )}

      <details className="mt-4">
        <summary className="font-semibold">{text.before}</summary>
        <ul className="mt-2 grid list-disc gap-1.5 pl-5">
          {Object.values(text.tips).map((tip) => (
            <li key={tip}>{tip}</li>
          ))}
        </ul>
      </details>

      {links.length > 0 && (
        <p className="mt-3 flex flex-wrap gap-x-6">
          {links.map(({ url, label }) => (
            <a key={label} href={url ?? undefined} {...EXTERNAL} className="link py-1">
              {label}
            </a>
          ))}
        </p>
      )}
      <p className="mt-3 text-sm text-muted">{format(text.disclaimer, { app })}</p>
    </section>
  );
}
