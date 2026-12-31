import { defaultDictionary } from "@/lib/i18n";
import { notFound } from "next/navigation";
import { format } from "@/lib/format";
import { getEnv } from "@/lib/env";
import { OG_SIZE, OgBrand, OgText, renderOg } from "@/lib/og";
import { getProfile, getProfileActivity } from "@/server/profile-queries";

export const size = OG_SIZE;
export const contentType = "image/png";

export default async function ProfileImage({ params }: { params: Promise<{ username: string }> }) {
  const user = await getProfile((await params).username);
  if (!user) notFound();
  const { profile: text } = defaultDictionary;
  const { games, proposals, teams } = await getProfileActivity(user.id);
  const colors = [...games.map(() => "#C6FF4D"), ...proposals.map(() => "#FF6A3D"), ...teams.map(() => "#45C7FF")];

  return renderOg(
    <>
      <div
        style={{ display: "flex", flexDirection: "column", justifyContent: "space-between", width: 720, padding: 56 }}
      >
        <OgBrand size={42} />
        <OgText title={user.username}>
          {user.bio ?? format(text.metaDescription, { username: user.username, app: getEnv().APP_NAME })}
        </OgText>
        <span style={{ fontSize: 27 }}>{user.xHandle ? `@${user.xHandle}` : ""}</span>
      </div>
      <div style={{ display: "flex", width: 480, alignItems: "center", justifyContent: "center" }}>
        <div
          style={{
            display: "flex",
            flexWrap: "wrap",
            alignContent: "center",
            justifyContent: "center",
            gap: 16,
            width: 370,
            height: 430,
            borderRadius: 32,
            border: "4px solid #FF6A3D",
            background: "#2B2832",
          }}
        >
          {Array.from({ length: 15 }, (_, index) => (
            <div
              key={index}
              style={{
                display: "flex",
                width: 88,
                height: 62,
                borderRadius: 12,
                background: colors[index] ?? "#121114",
              }}
            />
          ))}
        </div>
      </div>
    </>,
  );
}
