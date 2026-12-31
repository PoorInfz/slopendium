"use client";

import { useState } from "react";
import { useDictionary } from "#dictionary";
import { useAction } from "@/components/ui/action-button";
import { CopyButton } from "@/components/ui/copy-button";
import { format } from "@/lib/format";
import { createResetLinkAction } from "@/server/admin-actions";

export function ResetLinkButton({ user }: { user: { id: string; username: string; email: string } }) {
  const { admin } = useDictionary();
  const { run, pending, alert } = useAction();
  const [url, setUrl] = useState<string | null>(null);
  return (
    <>
      <button
        type="button"
        disabled={pending}
        aria-label={`${admin.resetLink}: ${user.username}`}
        className="btn"
        onClick={() =>
          run(async () => {
            const result = await createResetLinkAction(user.id);
            setUrl(result.url ?? null);
            return result;
          })
        }
      >
        {admin.resetLink}
      </button>
      <div role="status" className="w-full empty:hidden">
        {url && (
          <div className="notice">
            <p>{format(admin.resetLinkIntro, { email: user.email })}</p>
            <div className="mt-3 flex flex-wrap items-center gap-3">
              <code className="min-w-0 flex-1 basis-60 font-mono text-sm break-all">{url}</code>
              <CopyButton text={url} />
            </div>
          </div>
        )}
      </div>
      <span role="alert">{alert}</span>
    </>
  );
}
