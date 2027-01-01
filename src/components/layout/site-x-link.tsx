import { useDictionary } from "#dictionary";
import { XIcon } from "@/components/game/creator-link";
import { getEnv } from "@/lib/env";
import { format } from "@/lib/format";

// The site's X account. Without SITE_X in the settings, nothing is shown.
export function SiteXLink({ showHandle = false, className }: { showHandle?: boolean; className?: string }) {
  const { nav } = useDictionary();
  const { APP_NAME, SITE_X } = getEnv();
  if (!SITE_X) return null;
  const label = format(nav.onX, { app: APP_NAME });
  return (
    <a
      href={`https://x.com/${SITE_X}`}
      target="_blank"
      rel="me noopener"
      aria-label={showHandle ? `${label}: @${SITE_X}` : label}
      title={label}
      className={className}
    >
      <XIcon className={showHandle ? "size-3.5 shrink-0" : "size-[1.1rem]"} />
      {showHandle && `@${SITE_X}`}
    </a>
  );
}
