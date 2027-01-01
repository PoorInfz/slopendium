import type { ReactNode } from "react";
import { Corners } from "@/components/brand/corners";

// A console plate: the same plastic, edge and corner caps as the boxes.
export function Plate({ children, className = "" }: { children: ReactNode; className?: string }) {
  return (
    <div className={`plate ${className}`}>
      {children}
      <Corners />
    </div>
  );
}
