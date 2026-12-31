import type { ReactNode } from "react";
import { Corners } from "@/components/brand/corners";

// Placa de consola: el mismo plástico, filo y cantoneras de las cajas.
export function Plate({ children, className = "" }: { children: ReactNode; className?: string }) {
  return (
    <div className={`plate ${className}`}>
      {children}
      <Corners />
    </div>
  );
}
