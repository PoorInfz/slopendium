import "server-only";
import { readFile } from "node:fs/promises";
import path from "node:path";
import { ImageResponse } from "next/og";
import type { ReactNode } from "react";
import { logoDataUri } from "./brand";
import { getEnv } from "./env";
import { excerpt } from "./excerpt";

export const OG_SIZE = { width: 1200, height: 630 };

const readFont = (file: string) => readFile(path.join(process.cwd(), "assets/fonts", file));

export function OgBrand({ size }: { size: number }) {
  return (
    <div style={{ display: "flex", alignItems: "center", gap: size * 0.35 }}>
      {/* eslint-disable-next-line @next/next/no-img-element */}
      <img src={logoDataUri()} width={size} height={size} alt="" />
      <span style={{ fontFamily: "Bricolage", fontSize: size * 0.95, letterSpacing: "-0.03em" }}>
        {getEnv().APP_NAME}
      </span>
    </div>
  );
}

// Title and summary: the title shrinks if it's long.
export function OgText({ title, children }: { title: string; children: string }) {
  return (
    <div style={{ display: "flex", flexDirection: "column", gap: 20 }}>
      <div
        style={{
          fontFamily: "Bricolage",
          fontSize: title.length > 24 ? 56 : 80,
          lineHeight: 1,
          letterSpacing: "-0.03em",
        }}
      >
        {title}
      </div>
      <div style={{ fontSize: 27, lineHeight: 1.35, color: "#A5A0AD" }}>{excerpt(children, 220)}</div>
    </div>
  );
}

export async function renderOg(content: ReactNode, size = OG_SIZE): Promise<ImageResponse> {
  const [display, body, mono] = await Promise.all([
    readFont("bricolage-grotesque-latin-700-normal.woff"),
    readFont("dm-sans-latin-500-normal.woff"),
    readFont("space-mono-latin-700-normal.woff"),
  ]);
  return new ImageResponse(
    <div
      style={{
        width: "100%",
        height: "100%",
        display: "flex",
        background: "#121114",
        color: "#F5F3EE",
        fontFamily: "DM Sans",
      }}
    >
      {content}
    </div>,
    {
      ...size,
      fonts: [
        { name: "DM Sans", data: body, weight: 500 },
        { name: "Bricolage", data: display, weight: 700 },
        { name: "Space Mono", data: mono, weight: 700 },
      ],
      headers: { "Cache-Control": "public, max-age=3600" },
    },
  );
}
