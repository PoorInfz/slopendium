import type { PointerEvent } from "react";

// The shine on the label and the holographic foil follows the pointer, like light when you
// tilt a real box.
export function trackSheen(event: PointerEvent<HTMLElement>) {
  const { left, width } = event.currentTarget.getBoundingClientRect();
  const position = Math.min(1, Math.max(0, (event.clientX - left) / width));
  event.currentTarget.style.setProperty("--sheen", `${Math.round(position * 100)}%`);
}
