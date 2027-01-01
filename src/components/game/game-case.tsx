"use client";

import { type ReactNode, useState } from "react";
import { useDictionary } from "#dictionary";
import { format } from "@/lib/format";
import { Booklet, Cartridge, Tray } from "./cartridge";
import { type BoxGame, Cover } from "./cover";
import { Manual } from "./manual";
import { trackSheen } from "./sheen";

type GameCaseProps = { game: BoxGame; children: ReactNode };

// The open box: the instructions (the description) on one side and the cartridge on the
// other. The back of the lid is the cover.
export function GameCase({ game, children }: GameCaseProps) {
  const { game: text } = useDictionary();
  const [open, setOpen] = useState(true);
  const sizes = "(min-width: 1024px) 30rem, (min-width: 768px) 50vw, 100vw";

  return (
    <div className="case-room">
      <div className="case" data-open={open} onPointerMove={trackSheen}>
        <div className="case-lid">
          <div className="case-inside" inert={!open}>
            <Booklet>
              <Manual>{children}</Manual>
            </Booklet>
          </div>
          {/* A mouse shortcut: the button below does the same from the keyboard. */}
          <div className="case-cover" aria-hidden onClick={() => setOpen(true)}>
            <Cover game={game} sizes={sizes} priority />
          </div>
        </div>
        <div className="case-tray">
          <Tray>
            <Cartridge
              title={game.title}
              image={game.thumbnailUrl}
              alt={format(text.cartridge, { title: game.title })}
              sizes={sizes}
              eager
            />
          </Tray>
        </div>
      </div>
      <p className="mt-3 text-center">
        <button type="button" onClick={() => setOpen(!open)} className="link py-2 text-sm font-semibold text-muted">
          {open ? text.closeCase : text.openCase}
        </button>
      </p>
    </div>
  );
}
