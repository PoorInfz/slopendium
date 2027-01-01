"use client";

import { Check, Copy } from "lucide-react";
import { useEffect, useState } from "react";
import { useDictionary } from "#dictionary";

export function CopyButton({ text }: { text: string }) {
  const { copy } = useDictionary();
  const [status, setStatus] = useState<"action" | "done" | "failed">("action");

  useEffect(() => {
    if (status === "action") return;
    const timer = setTimeout(() => setStatus("action"), 2500);
    return () => clearTimeout(timer);
  }, [status]);

  const Icon = status === "done" ? Check : Copy;
  return (
    <button
      type="button"
      className="btn shrink-0"
      onClick={() =>
        // clipboard doesn't exist if the site is served without HTTPS.
        Promise.resolve()
          .then(() => navigator.clipboard.writeText(text))
          .then(
            () => setStatus("done"),
            () => setStatus("failed"),
          )
      }
    >
      <Icon aria-hidden size={16} />
      <span aria-live="polite">{copy[status]}</span>
    </button>
  );
}
