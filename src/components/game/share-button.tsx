"use client";

import { Download, Share2 } from "lucide-react";
import { useId, useState, useSyncExternalStore } from "react";
import { useDictionary } from "#dictionary";
import { CopyButton } from "@/components/ui/copy-button";
import { format } from "@/lib/format";
import { XIcon } from "./creator-link";

type ShareButtonProps = {
  game: { slug: string; title: string; creatorX: string | null };
  site: { name: string; url: string; x?: string };
};

const openModal = (dialog: HTMLDialogElement | null) => dialog?.showModal();

// Sharing the image as a file only exists in some browsers, mostly on phones. The rest
// still have the download button.
const canShareFiles = () =>
  typeof navigator.canShare === "function" &&
  navigator.canShare({ files: [new File([], "box.png", { type: "image/png" })] });
const never = () => () => {};

const escapeHtml = (text: string) => text.replaceAll("&", "&amp;").replaceAll('"', "&quot;").replaceAll("<", "&lt;");

function Snippet({ label, code }: { label: string; code: string }) {
  return (
    <div>
      <p className="mb-1.5 text-sm text-muted">{label}</p>
      <div className="flex items-center gap-3">
        <code
          tabIndex={0}
          className="screen min-w-0 flex-1 overflow-x-auto px-3 py-2.5 font-mono text-sm whitespace-nowrap"
        >
          {code}
        </code>
        <CopyButton text={code} />
      </div>
    </div>
  );
}

function ShareDialog({ game, site, onClose }: ShareButtonProps & { onClose: () => void }) {
  const { share, game: gameText } = useDictionary();
  const headingId = useId();
  const canShare = useSyncExternalStore(never, canShareFiles, () => false);
  const [image, setImage] = useState<File | null>(null);

  const pageUrl = `${site.url}/games/${game.slug}`;
  const imageUrl = `/api/games/${game.slug}/box.png`;
  const fileName = `${game.slug}-box.png`;
  const text = format(game.creatorX ? share.textBy : share.text, {
    title: game.title,
    creator: `@${game.creatorX}`,
    site: site.x ? `@${site.x}` : site.name,
  });
  const badgeUrl = `${site.url}/api/games/${game.slug}/badge.svg`;
  const badgeAlt = format(gameText.badgeAlt, { title: game.title, app: site.name });

  // The browser only allows sharing right after a press, so the image is prepared beforehand.
  const prepare = async () => {
    const response = await fetch(imageUrl);
    if (response.ok) setImage(new File([await response.blob()], fileName, { type: "image/png" }));
  };

  return (
    <dialog
      ref={openModal}
      onClose={onClose}
      aria-labelledby={headingId}
      className="m-auto w-[min(46rem,calc(100%-2rem))] rounded-2xl border border-line bg-raised p-5 text-left text-base text-ink backdrop:bg-black/70 sm:p-7"
    >
      <div className="grid grid-cols-1 gap-6 sm:grid-cols-[15rem_1fr]">
        {/* The image is already served at its size: it doesn't need optimizing. */}
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img
          src={imageUrl}
          alt={format(share.imageAlt, { title: game.title })}
          width={1080}
          height={1350}
          onLoad={canShare ? () => void prepare() : undefined}
          className="mx-auto h-auto w-full max-w-60 rounded-xl bg-[#1b1920]"
        />
        <div className="flex min-w-0 flex-col">
          <h2 id={headingId} className="text-2xl [overflow-wrap:anywhere]">
            {format(share.title, { title: game.title })}
          </h2>
          <p className="mt-2 text-muted">{share.intro}</p>
          <div className="mt-5 flex flex-wrap gap-3">
            {canShare && (
              <button
                type="button"
                disabled={!image}
                className="btn btn-play"
                // Closing the share menu without choosing anything isn't an error.
                onClick={() => image && navigator.share({ files: [image], text: `${text} ${pageUrl}` }).catch(() => {})}
              >
                <Share2 aria-hidden size={17} />
                {share.send}
              </button>
            )}
            <a href={imageUrl} download={fileName} className={canShare ? "btn" : "btn btn-play"}>
              <Download aria-hidden size={17} />
              {share.download}
            </a>
            <a
              href={`https://x.com/intent/post?${new URLSearchParams({ text, url: pageUrl })}`}
              target="_blank"
              rel="noopener noreferrer"
              className="btn"
            >
              <XIcon className="size-4" />
              {share.post}
            </a>
          </div>
        </div>
      </div>

      <h3 className="mt-8 mb-3 flex flex-wrap items-center justify-between gap-3 text-lg font-bold">
        {share.badge}
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img src={`/api/games/${game.slug}/badge.svg`} alt={badgeAlt} height={28} className="h-7 max-w-full" />
      </h3>
      <div className="grid grid-cols-1 gap-4">
        <Snippet
          label={share.html}
          code={`<a href="${pageUrl}"><img src="${badgeUrl}" alt="${escapeHtml(badgeAlt)}" height="28"></a>`}
        />
        <Snippet label={share.markdown} code={`[![${badgeAlt.replace(/[[\]\\]/g, "")}](${badgeUrl})](${pageUrl})`} />
      </div>
      <form method="dialog" className="mt-7 flex justify-end">
        <button type="submit" className="btn">
          {share.close}
        </button>
      </form>
    </dialog>
  );
}

export function ShareButton(props: ShareButtonProps) {
  const { share } = useDictionary();
  const [isOpen, setIsOpen] = useState(false);
  return (
    <>
      <button type="button" className="btn" onClick={() => setIsOpen(true)}>
        <Share2 aria-hidden size={17} />
        {share.action}
      </button>
      {/* The image is drawn when it opens, not on every visit. */}
      {isOpen && <ShareDialog {...props} onClose={() => setIsOpen(false)} />}
    </>
  );
}
