"use client";

import Link from "next/link";
import {
  type ReactNode,
  type PointerEvent as ReactPointerEvent,
  type MouseEvent,
  useEffect,
  useRef,
  useState,
} from "react";
import { trackSheen } from "./sheen";

type State = "rest" | "tapped" | "dismissed";
type BoxStageProps = { href?: string; label?: string; children: ReactNode };

const MARGIN = 12;
const ZOOM = 1.12;
const LID_SWELL = 1.07;

// La caja abierta ocupa el doble de ancho. Se centra sobre su sitio en la
// estantería y se desplaza lo justo para no salirse de la pantalla.
function placeInViewport(stage: HTMLElement) {
  const { left, width } = stage.getBoundingClientRect();
  const viewport = document.documentElement.clientWidth;
  const zoom = Math.min(ZOOM, (viewport - MARGIN * 2) / (width * (1 + LID_SWELL)));
  const half = width * zoom;
  const center = left + width / 2;
  // La perspectiva agranda la tapa, que queda más cerca de quien mira.
  const lid = half * LID_SWELL;
  const middle = Math.min(Math.max(center, lid + MARGIN), viewport - half - MARGIN);
  // La bandeja queda a la derecha del centro y la tapa, a la izquierda.
  stage.style.setProperty("--shift", `${middle + half / 2 - center}px`);
  stage.style.setProperty("--zoom", String(zoom));
}

// Con ratón o teclado, la caja se abre al pasar por encima o al recibir el foco
// (lo hace el CSS) y el clic lleva a la ficha. En pantallas táctiles, el primer
// toque la abre y el segundo lleva a la ficha. Escape la cierra.
export function BoxStage({ href, label, children }: BoxStageProps) {
  const stageRef = useRef<HTMLAnchorElement & HTMLDivElement>(null);
  const pointerRef = useRef("mouse");
  const [state, setState] = useState<State>("rest");

  useEffect(() => {
    if (state !== "tapped") return;
    const closeOutside = (event: PointerEvent) => {
      if (event.target instanceof Node && !stageRef.current?.contains(event.target)) setState("rest");
    };
    document.addEventListener("pointerdown", closeOutside);
    return () => document.removeEventListener("pointerdown", closeOutside);
  }, [state]);

  const place = () => {
    if (stageRef.current) placeInViewport(stageRef.current);
  };
  const reset = () => setState((current) => (current === "dismissed" ? "rest" : current));

  const props = {
    ref: stageRef,
    "data-state": state,
    className: "box-stage",
    onPointerEnter: place,
    onPointerMove: trackSheen,
    onFocus: place,
    onPointerLeave: reset,
    onBlur: reset,
    onPointerDown: (event: ReactPointerEvent) => {
      pointerRef.current = event.pointerType;
    },
    onKeyDown: (event: { key: string }) => {
      if (event.key === "Escape") setState("dismissed");
    },
    onClick: (event: MouseEvent) => {
      // detail es 0 si el clic viene del teclado o de un lector de pantalla.
      const isTouch = pointerRef.current !== "mouse" && event.detail > 0;
      if (!isTouch || state === "tapped") {
        if (!href) setState("rest");
        return;
      }
      event.preventDefault();
      place();
      setState("tapped");
    },
  };

  return href ? (
    <Link href={href} aria-label={label} {...props}>
      {children}
    </Link>
  ) : (
    <div {...props}>{children}</div>
  );
}
