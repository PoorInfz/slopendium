import { defaultDictionary } from "@/lib/i18n";
import { readFile } from "node:fs/promises";
import path from "node:path";
import { notFound } from "next/navigation";
import sharp from "sharp";
import { OG_SIZE, OgBrand, OgText, renderOg } from "@/lib/og";
import { fileName, getStorage } from "@/lib/storage";
import { getPublishedGame } from "@/server/game-queries";

export const size = OG_SIZE;
export const contentType = "image/png";

// La librería que dibuja la tarjeta no admite WebP: la carátula se pasa a JPEG.
async function readCover(url: string): Promise<string | null> {
  const data = url.startsWith("/seed/")
    ? await readFile(path.join(process.cwd(), "public/seed", path.basename(url)))
    : await getStorage().get(fileName(url));
  if (!data) return null;
  const jpeg = await sharp(data).resize(640, 630, { fit: "cover" }).jpeg({ quality: 88 }).toBuffer();
  return `data:image/jpeg;base64,${jpeg.toString("base64")}`;
}

export default async function GameImage({ params }: { params: Promise<{ slug: string }> }) {
  const game = await getPublishedGame((await params).slug);
  if (!game) notFound();
  const { license, engine } = defaultDictionary;
  const cover = await readCover(game.thumbnailUrl);

  return renderOg(
    <>
      <div
        style={{ display: "flex", flexDirection: "column", justifyContent: "space-between", width: 560, padding: 56 }}
      >
        <OgBrand size={42} />
        <OgText title={game.title}>{game.summary}</OgText>
        <div style={{ display: "flex", justifyContent: "space-between", fontSize: 27 }}>
          <span>{game.creatorX ? `@${game.creatorX}` : game.author}</span>
          <span style={{ color: "#C6FF4D" }}>{`${license[game.licenseCode]} / ${engine[game.engine]}`}</span>
        </div>
      </div>
      {cover && <img src={cover} width={640} height={630} alt="" />}
    </>,
  );
}
