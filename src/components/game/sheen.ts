import type { PointerEvent } from "react";

// El brillo de la etiqueta y de la lámina holográfica sigue al puntero, como la
// luz al inclinar una caja de verdad.
export function trackSheen(event: PointerEvent<HTMLElement>) {
  const { left, width } = event.currentTarget.getBoundingClientRect();
  const position = Math.min(1, Math.max(0, (event.clientX - left) / width));
  event.currentTarget.style.setProperty("--sheen", `${Math.round(position * 100)}%`);
}
