import type { ReactNode } from "react";

export function MessagePage({ title, body, children }: { title: string; body: string; children: ReactNode }) {
  return (
    <div className="mx-auto max-w-2xl px-4 py-20 sm:px-6">
      <h1 className="text-5xl">{title}</h1>
      <p className="mt-4 text-lg text-muted">{body}</p>
      <div className="mt-8">{children}</div>
    </div>
  );
}
