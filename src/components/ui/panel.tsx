import type { ReactNode } from "react";
import { Plate } from "./plate";

export function Panel({ id, title, children }: { id: string; title: string; children: ReactNode }) {
  return (
    <section id={id} aria-labelledby={`${id}-titulo`} className="mt-14">
      <h2 id={`${id}-titulo`} className="heading mb-5 text-3xl">
        {title}
      </h2>
      {children}
    </section>
  );
}

export function PromptBlock({ children, action }: { children: string; action: ReactNode }) {
  return (
    <Plate className="p-5">
      <pre
        tabIndex={0}
        className="screen screen-lab max-h-96 overflow-auto p-5 font-mono text-sm whitespace-pre-wrap [overflow-wrap:anywhere]"
      >
        {children}
      </pre>
      <div className="mt-5 flex justify-end">{action}</div>
    </Plate>
  );
}
