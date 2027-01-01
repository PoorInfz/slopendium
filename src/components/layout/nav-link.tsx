"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import type { ReactNode } from "react";

// A menu link with a light that turns on in its section.
export function NavLink({ href, section, children }: { href: string; section: string; children: ReactNode }) {
  const isCurrent = usePathname().startsWith(section);
  return (
    <Link
      href={href}
      aria-current={isCurrent ? "true" : undefined}
      className="group inline-flex items-center gap-2 py-2 underline-offset-4 hover:underline"
    >
      <span aria-hidden className="led group-aria-[current]:led-on" />
      {children}
    </Link>
  );
}
