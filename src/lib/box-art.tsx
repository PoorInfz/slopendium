/* eslint-disable @next/next/no-img-element -- this is drawn as an image, it isn't HTML */
import "server-only";
import { readFile } from "node:fs/promises";
import path from "node:path";
import sharp from "sharp";
import type { Game } from "@/server/game-queries";
import { logoDataUri, PADS } from "./brand";
import { CLOSED_SOURCE, type CryptoRisk, type License } from "./catalog";
import { cryptoRisk } from "./crypto";
import { defaultDictionary } from "./i18n";
import { fileName, getStorage } from "./storage";

// A game's box drawn as an image: the same front you see on the site
// (components/game/cover.tsx), standing up in perspective. Measurements are percentages of
// the front's width, like the cqi units over there.
const [LIME, CORAL, , CYAN] = PADS.map((pad) => pad.fill);
const RISK_COLORS: Record<CryptoRisk, string> = { LOW: "#dcd9e2", MEDIUM: "#ffb340", HIGH: "#ff7a7a" };
const PAPER = "#F6F3EC";
const INK = "#18171B";

const HEIGHT = 125;
const SPINE = 14;
// Space for the cover art, including its paper margin.
const ART = { width: 91.4, height: 68.8 };
// Tilt of the front and the spine, in degrees.
const FRONT_TILT = 3;
const SPINE_TILT = 11;
const rise = (width: number, degrees: number) => width * Math.tan((degrees * Math.PI) / 180);

// Space the whole box takes up for a given front width.
export const boxSize = (width: number) => ({
  width: width * (1 + SPINE / 100),
  height: (width / 100) * (HEIGHT + rise(100, FRONT_TILT) + rise(SPINE, SPINE_TILT)),
});

// The drawing library doesn't support WebP, so the cover is converted to JPEG.
async function readCover(url: string): Promise<string | null> {
  const data = url.startsWith("/seed/")
    ? await readFile(path.join(process.cwd(), "public/seed", path.basename(url)))
    : await getStorage().get(fileName(url));
  if (!data) return null;
  const jpeg = await sharp(data).resize(920, 740, { fit: "cover" }).jpeg({ quality: 90 }).toBuffer();
  return `data:image/jpeg;base64,${jpeg.toString("base64")}`;
}

const STARBURST = Array.from({ length: 48 }, (_, index) => {
  const radius = index % 2 === 0 ? 50 : 45.5;
  const angle = (index / 48) * Math.PI * 2;
  return `${(50 + Math.cos(angle) * radius).toFixed(1)},${(50 + Math.sin(angle) * radius).toFixed(1)}`;
}).join(" ");

function Seal({ code, size }: { code: License; size: number }) {
  const words = defaultDictionary.license[code].split(" ");
  const fontSize = Math.min(21, 86 / Math.max(...words.map((word) => word.length)), 52 / words.length);
  const isOpen = code !== CLOSED_SOURCE;
  const foil = isOpen ? [LIME, "#ffffff", CYAN, "#ffd9c9", CORAL] : ["#ffffff", "#8d8996", "#f1eff5", "#6b6676"];
  return (
    <div style={{ display: "flex", position: "relative", width: size, height: size, transform: "rotate(-9deg)" }}>
      <svg width={size} height={size} viewBox="0 0 100 100" style={{ position: "absolute" }}>
        <defs>
          <linearGradient id="foil" x1="0" y1="0" x2="1" y2="1">
            {foil.map((color, index) => (
              <stop key={index} offset={index / (foil.length - 1)} stopColor={color} />
            ))}
          </linearGradient>
        </defs>
        <polygon points={STARBURST} fill="url(#foil)" />
        <circle cx="50" cy="50" r="35" fill={isOpen ? LIME : "#232128"} stroke="#121114" strokeWidth="1.2" />
        <circle
          cx="50"
          cy="50"
          r="31.5"
          fill="none"
          stroke={isOpen ? "#121114" : "#a5a0ad"}
          strokeWidth="0.9"
          strokeDasharray="1.6 1.6"
        />
      </svg>
      <div
        style={{
          display: "flex",
          flexDirection: "column",
          width: size,
          height: size,
          alignItems: "center",
          justifyContent: "center",
          fontFamily: "Space Mono",
          fontSize: (fontSize * size) / 100,
          lineHeight: 1.02,
          color: isOpen ? "#121114" : "#f5f3ee",
        }}
      >
        {words.map((word) => (
          <span key={word}>{word}</span>
        ))}
      </div>
    </div>
  );
}

function Spine({ title, unit }: { title: string; unit: number }) {
  const length = (HEIGHT - 42) * unit;
  const width = SPINE * unit;
  return (
    <div
      style={{
        display: "flex",
        width,
        height: HEIGHT * unit,
        padding: `${3.2 * unit}px ${1.5 * unit}px`,
        borderRadius: 1.4 * unit,
        background: "linear-gradient(90deg, #121015, #2c2933 60%, #1b1920)",
        boxShadow: "inset 0 0 0 2px #4d4957",
        transform: `skewY(${SPINE_TILT}deg)`,
        transformOrigin: "right top",
      }}
    >
      <div
        style={{
          display: "flex",
          flexDirection: "column",
          flex: 1,
          alignItems: "center",
          justifyContent: "space-between",
          padding: `${3 * unit}px 0`,
          borderRadius: 0.8 * unit,
          background: "linear-gradient(90deg, #0d0c0f, #211f27)",
          boxShadow: "inset 0 0 0 2px #ffffff1f",
        }}
      >
        <img src={logoDataUri()} width={6.6 * unit} height={6.6 * unit} alt="" />
        <div
          style={{
            display: "flex",
            width: 9 * unit,
            height: length,
            position: "relative",
          }}
        >
          <div
            style={{
              display: "block",
              position: "absolute",
              left: 9 * unit,
              top: 0,
              width: length,
              height: 9 * unit,
              fontFamily: "Bricolage",
              fontSize: 7.2 * unit,
              lineHeight: 1.2,
              letterSpacing: "-0.01em",
              whiteSpace: "nowrap",
              overflow: "hidden",
              textOverflow: "ellipsis",
              transform: "rotate(90deg)",
              transformOrigin: "left top",
            }}
          >
            {title}
          </div>
        </div>
        <div style={{ display: "flex", flexDirection: "column", gap: unit }}>
          {[LIME, CORAL, CYAN].map((color) => (
            <div
              key={color}
              style={{ width: 6.6 * unit, height: 4.4 * unit, borderRadius: 1.2 * unit, background: color }}
            />
          ))}
        </div>
      </div>
    </div>
  );
}

// Metal corner caps in the logo's colours.
function Corners({ unit }: { unit: number }) {
  const cap = "M0 11 L0 2.4 Q0 0 2.4 0 L11 0 Q4.6 4.6 0 11Z";
  const corners = [
    { color: LIME, transform: "" },
    { color: CORAL, transform: "translate(100 0) scale(-1 1)" },
    { color: "#8d8996", transform: `translate(0 ${HEIGHT}) scale(1 -1)` },
    { color: CYAN, transform: `translate(100 ${HEIGHT}) scale(-1 -1)` },
  ];
  return (
    <svg
      width={100 * unit}
      height={HEIGHT * unit}
      viewBox={`0 0 100 ${HEIGHT}`}
      style={{ position: "absolute", top: 0, left: 0 }}
    >
      {corners.map(({ color, transform }) => (
        <path key={color} d={cap} fill={color} transform={transform} />
      ))}
    </svg>
  );
}

function Front({ game, cover, unit }: { game: Game; cover: string | null; unit: number }) {
  const { engine, gameStatus, genre, platform, crypto } = defaultDictionary;
  const risk = cryptoRisk(game);
  const isLong = game.title.length > 26;
  return (
    <div
      style={{
        display: "flex",
        position: "relative",
        width: 100 * unit,
        height: HEIGHT * unit,
        padding: `${3.2 * unit}px ${3.6 * unit}px ${3.2 * unit}px ${5 * unit}px`,
        borderRadius: 2.4 * unit,
        background: "linear-gradient(160deg, #3a3742, #26242c 45%, #1b1920)",
        boxShadow: "inset 0 0 0 2px #5a5565",
        transform: `skewY(-${FRONT_TILT}deg)`,
        transformOrigin: "left top",
      }}
    >
      <Corners unit={unit} />
      <div
        style={{
          display: "flex",
          flexDirection: "column",
          position: "relative",
          flex: 1,
          overflow: "hidden",
          borderRadius: 0.8 * unit,
          // The top band is dark: this way the paper doesn't show at the edge.
          background: `linear-gradient(#121114 ${5 * unit}px, ${PAPER} ${5 * unit}px)`,
          color: INK,
        }}
      >
        <div
          style={{
            display: "flex",
            alignItems: "center",
            gap: 2 * unit,
            height: 9.6 * unit,
            padding: `0 ${3 * unit}px`,
            background: "linear-gradient(#2a2730, #121114 60%)",
            color: "#f5f3ee",
            fontFamily: "Space Mono",
            fontSize: 4.1 * unit,
          }}
        >
          <img src={logoDataUri()} width={6 * unit} height={6 * unit} alt="" />
          <span>{engine[game.engine]}</span>
          <span style={{ marginLeft: "auto" }}>{gameStatus[game.status]}</span>
        </div>
        <div
          style={{
            display: "flex",
            position: "relative",
            height: ART.height * unit,
            padding: 1.1 * unit,
          }}
        >
          {cover && (
            <img
              src={cover}
              alt=""
              width={(ART.width - 2.2) * unit}
              height={(ART.height - 2.2) * unit}
              style={{ objectFit: "cover", border: `${0.4 * unit}px solid ${INK}` }}
            />
          )}
          {risk && (
            <div
              style={{
                display: "flex",
                position: "absolute",
                top: 4.4 * unit,
                left: 1.5 * unit,
                padding: `${1.2 * unit}px ${2.8 * unit}px ${1.4 * unit}px ${2.4 * unit}px`,
                borderRadius: `0 ${1.6 * unit}px ${1.6 * unit}px 0`,
                background: RISK_COLORS[risk.level],
                color: "#121114",
                fontFamily: "Bricolage",
                fontSize: 5 * unit,
                lineHeight: 1.1,
              }}
            >
              {crypto.badges[risk.level]}
            </div>
          )}
        </div>
        <div style={{ display: "flex", height: 2 * unit }}>
          {[LIME, CORAL, CYAN].map((color) => (
            <div key={color} style={{ flex: 1, background: color }} />
          ))}
        </div>
        <div style={{ display: "flex", height: 21 * unit, padding: `${3 * unit}px ${29 * unit}px 0 ${3.4 * unit}px` }}>
          <div
            style={{
              display: "block",
              fontFamily: "Bricolage",
              fontSize: (isLong ? 5.7 : 8.4) * unit,
              lineHeight: 1.02,
              letterSpacing: "-0.03em",
              lineClamp: isLong ? 3 : 2,
            }}
          >
            {game.title}
          </div>
        </div>
        <div
          style={{
            display: "flex",
            justifyContent: "space-between",
            margin: `${1.6 * unit}px ${3.4 * unit}px 0`,
            height: 9 * unit,
            paddingTop: 1.2 * unit,
            borderTop: `${0.4 * unit}px solid ${INK}`,
            fontFamily: "Space Mono",
            fontSize: 4 * unit,
          }}
        >
          <span>{game.creatorX ? `@${game.creatorX}` : game.author}</span>
          <span>{genre[game.genre[0] ?? "other"]}</span>
        </div>
        <div
          style={{
            display: "flex",
            flex: 1,
            padding: `${unit}px ${3.4 * unit}px`,
            background: "#ddd7cc",
            fontSize: 3.5 * unit,
            whiteSpace: "nowrap",
          }}
        >
          {game.platforms.map((code) => platform[code]).join(" / ")}
        </div>
        <div style={{ display: "flex", position: "absolute", right: 3.4 * unit, bottom: 17 * unit }}>
          <Seal code={game.licenseCode} size={26 * unit} />
        </div>
      </div>
      {/* Shine of the plastic sleeve */}
      <div
        style={{
          position: "absolute",
          top: 2 * unit,
          right: 2.4 * unit,
          bottom: 2 * unit,
          left: 3.8 * unit,
          borderRadius: 1.4 * unit,
          background:
            "linear-gradient(112deg, #ffffff3d 0%, #ffffff2b 13%, #ffffff0f 22%, #ffffff00 31%, #ffffff00 58%, #ffffff1c 60%, #ffffff1c 66%, #ffffff00 68%)",
          boxShadow: "inset 0 0 0 2px #ffffff26",
        }}
      />
    </div>
  );
}

// The top of the box: joins the upper edges of the front and the spine.
function Lid({ unit }: { unit: number }) {
  const front = rise(100, FRONT_TILT);
  const spine = rise(SPINE, SPINE_TILT);
  const box = boxSize(100);
  return (
    <svg
      width={box.width * unit}
      height={box.height * unit}
      viewBox={`0 0 ${box.width} ${box.height}`}
      style={{ position: "absolute", top: 0, left: 0 }}
    >
      <defs>
        <linearGradient id="lid" x1="0" y1="0" x2="1" y2="0">
          <stop offset="0" stopColor="#6d6779" />
          <stop offset="1" stopColor="#3d3947" />
        </linearGradient>
      </defs>
      <path
        d={`M0 ${front + 1.2} L${SPINE} ${front + spine + 1.2} L${SPINE + 98} ${spine + 1.2} L98 1.2Z`}
        fill="url(#lid)"
        stroke="#7d778a"
        strokeWidth="0.3"
        strokeLinejoin="round"
      />
    </svg>
  );
}

export async function BoxArt({ game, width }: { game: Game; width: number }) {
  const unit = width / 100;
  const box = boxSize(width);
  const cover = await readCover(game.thumbnailUrl);
  const top = (rise(100, FRONT_TILT) + rise(SPINE, SPINE_TILT)) * unit;
  return (
    <div style={{ display: "flex", position: "relative", width: box.width, height: box.height }}>
      <Lid unit={unit} />
      <div style={{ display: "flex", position: "absolute", top, left: 0 }}>
        <Spine title={game.title} unit={unit} />
      </div>
      <div style={{ display: "flex", position: "absolute", top, left: SPINE * unit }}>
        <Front game={game} cover={cover} unit={unit} />
      </div>
    </div>
  );
}
