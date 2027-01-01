import { notFound } from "next/navigation";
import { BoxArt } from "@/lib/box-art";
import { defaultDictionary } from "@/lib/i18n";
import { OG_SIZE, OgBrand, OgText, renderOg } from "@/lib/og";
import { getPublishedGame } from "@/server/game-queries";

export const size = OG_SIZE;
export const contentType = "image/png";

export default async function GameImage({ params }: { params: Promise<{ slug: string }> }) {
  const game = await getPublishedGame((await params).slug);
  if (!game) notFound();
  const { license, engine } = defaultDictionary;

  return renderOg(
    <div
      style={{
        display: "flex",
        width: "100%",
        alignItems: "center",
        background: "radial-gradient(circle at 78% 45%, #46405a 0%, #221f29 42%, #121114 75%)",
      }}
    >
      <div
        style={{
          display: "flex",
          flexDirection: "column",
          justifyContent: "space-between",
          width: 650,
          height: "100%",
          padding: 56,
        }}
      >
        <OgBrand size={42} />
        <OgText title={game.title}>{game.summary}</OgText>
        <div style={{ display: "flex", justifyContent: "space-between", fontSize: 27 }}>
          <span>{game.creatorX ? `@${game.creatorX}` : game.author}</span>
          <span style={{ color: "#C6FF4D" }}>{`${license[game.licenseCode]} / ${engine[game.engine]}`}</span>
        </div>
      </div>
      {await BoxArt({ game, width: 420 })}
    </div>,
  );
}
