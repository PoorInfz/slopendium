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

// An open box is twice as wide. It's centred over its place on the shelf and shifted just
// enough to stay on screen.
function placeInViewport(stage: HTMLElement) {
  const { left, width } = stage.getBoundingClientRect();
  const viewport = document.documentElement.clientWidth;
  const zoom = Math.min(ZOOM, (viewport - MARGIN * 2) / (width * (1 + LID_SWELL)));
  const half = width * zoom;
  const center = left + width / 2;
  // Perspective enlarges the lid, which sits closer to the viewer.
  const lid = half * LID_SWELL;
  const middle = Math.min(Math.max(center, lid + MARGIN), viewport - half - MARGIN);
  // The tray is to the right of the centre and the lid to the left.
  stage.style.setProperty("--shift", `${middle + half / 2 - center}px`);
  stage.style.setProperty("--zoom", String(zoom));
}

// With a mouse or keyboard, the box opens on hover or focus (done in CSS) and a click goes
// to the game page. On touch screens, the first tap opens it and the second goes to the
// page. Escape closes it.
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
      // detail is 0 if the click comes from the keyboard or a screen reader.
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
