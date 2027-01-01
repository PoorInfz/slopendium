"use client";

import { type ReactNode, useState, useTransition } from "react";
import { useDictionary } from "#dictionary";
import type { ActionResult } from "@/server/action-kit";

// Runs an action and shows its error, if there is one.
export function useAction() {
  const { errors } = useDictionary();
  const [problem, setProblem] = useState<string | null>(null);
  const [pending, startTransition] = useTransition();
  const run = (action: () => Promise<ActionResult>) =>
    startTransition(async () => {
      setProblem(null);
      const result = await action().catch((): ActionResult => ({ ok: false, message: errors.saveFailed }));
      if (!result.ok) setProblem(result.message);
    });
  return { run, pending, alert: problem && <p className="notice notice-alert">{problem}</p> };
}

type ActionButtonProps = {
  children: ReactNode;
  // For people who can't see which list item it refers to.
  description?: string;
  className?: string;
  action: () => Promise<ActionResult>;
};

export function ActionButton({ children, description, className, action }: ActionButtonProps) {
  const { run, pending, alert } = useAction();
  return (
    <>
      <button
        type="button"
        disabled={pending}
        aria-label={description}
        onClick={() => run(action)}
        className={className ?? "link py-1 text-sm text-alert"}
      >
        {children}
      </button>
      <span role="alert">{alert}</span>
    </>
  );
}
