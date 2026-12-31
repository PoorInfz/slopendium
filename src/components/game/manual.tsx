"use client";

import { ChevronLeft, ChevronRight } from "lucide-react";
import { type ReactNode, useEffect, useRef, useState } from "react";
import { useDictionary } from "#dictionary";
import { format } from "@/lib/format";

// Librillo de instrucciones. El texto se reparte en columnas del ancho de la
// página, así que pasar página es desplazarse en horizontal. Sin JavaScript se
// lee deslizando.
export function Manual({ children }: { children: ReactNode }) {
  const { game } = useDictionary();
  const pagesRef = useRef<HTMLDivElement>(null);
  const [{ page, pages }, setPosition] = useState({ page: 1, pages: 1 });

  useEffect(() => {
    const element = pagesRef.current;
    if (!element) return;
    const measure = () => {
      const step = element.clientWidth + Number.parseFloat(getComputedStyle(element).columnGap);
      const total = Math.max(1, Math.round((element.scrollWidth + step - element.clientWidth) / step));
      setPosition({ page: Math.min(total, Math.round(element.scrollLeft / step) + 1), pages: total });
    };
    const resize = new ResizeObserver(measure);
    resize.observe(element);
    if (element.firstElementChild) resize.observe(element.firstElementChild);
    element.addEventListener("scroll", measure, { passive: true });
    return () => {
      resize.disconnect();
      element.removeEventListener("scroll", measure);
    };
  }, [children]);

  function turn(direction: 1 | -1) {
    const element = pagesRef.current;
    if (!element) return;
    const step = element.clientWidth + Number.parseFloat(getComputedStyle(element).columnGap);
    element.scrollTo({ left: (page - 1 + direction) * step, behavior: "smooth" });
  }

  return (
    <div className="manual">
      <h2 className="booklet-heading mx-[1.4rem] mt-5 mb-4 text-2xl">{game.instructions}</h2>
      <div ref={pagesRef} tabIndex={0} role="region" aria-label={game.instructions} className="manual-pages">
        {children}
      </div>
      <div className="flex min-h-12 items-center justify-between px-2 font-mono text-sm">
        {pages > 1 && (
          <>
            <button
              type="button"
              aria-label={game.previousPage}
              disabled={page === 1}
              onClick={() => turn(-1)}
              className="grid size-11 place-items-center disabled:opacity-30"
            >
              <ChevronLeft aria-hidden size={20} />
            </button>
            <span aria-live="polite">{format(game.pageOf, { page, pages })}</span>
            <button
              type="button"
              aria-label={game.nextPage}
              disabled={page === pages}
              onClick={() => turn(1)}
              className="grid size-11 place-items-center disabled:opacity-30"
            >
              <ChevronRight aria-hidden size={20} />
            </button>
          </>
        )}
      </div>
    </div>
  );
}
