import { defaultDictionary } from "@/lib/i18n";
import { notFound } from "next/navigation";
import { OG_SIZE, OgBrand, OgText, renderOg } from "@/lib/og";
import { getPublishedProposal } from "@/server/proposal-queries";

export const size = OG_SIZE;
export const contentType = "image/png";

const REEL = { display: "flex", width: 78, height: 78, borderRadius: 39, border: "22px solid #F5F3EE" };

// La misma maqueta en casete que se ve en The Lab.
export default async function ProposalImage({ params }: { params: Promise<{ slug: string }> }) {
  const proposal = await getPublishedProposal((await params).slug);
  if (!proposal) notFound();
  const { proposalStatus } = defaultDictionary;

  return renderOg(
    <>
      <div
        style={{ display: "flex", flexDirection: "column", justifyContent: "space-between", width: 600, padding: 56 }}
      >
        <OgBrand size={42} />
        <OgText title={proposal.title}>{proposal.pitch}</OgText>
        <div style={{ display: "flex", flexDirection: "column", gap: 8, fontSize: 27 }}>
          <span>{proposal.authorX ? `@${proposal.authorX}` : proposal.author}</span>
          <span style={{ color: "#FF8A66" }}>{proposalStatus[proposal.status]}</span>
        </div>
      </div>
      <div style={{ display: "flex", width: 600, alignItems: "center", justifyContent: "center" }}>
        <div
          style={{
            display: "flex",
            width: 510,
            height: 324,
            padding: 28,
            borderRadius: 24,
            border: "4px solid #FF6A3D",
            background: "#3A3643",
          }}
        >
          <div
            style={{
              display: "flex",
              flexDirection: "column",
              width: "100%",
              height: 214,
              borderRadius: 12,
              background: "#F6F3EC",
              overflow: "hidden",
            }}
          >
            <div style={{ display: "flex", height: 70 }} />
            <div
              style={{
                display: "flex",
                height: 104,
                alignItems: "center",
                justifyContent: "center",
                background: "#FF6A3D",
              }}
            >
              <div
                style={{
                  display: "flex",
                  width: 290,
                  height: 92,
                  padding: "0 7px",
                  borderRadius: 46,
                  alignItems: "center",
                  justifyContent: "space-between",
                  background: "#17161B",
                }}
              >
                <div style={REEL} />
                <div style={REEL} />
              </div>
            </div>
            <div style={{ display: "flex", height: 12, background: "#C6FF4D" }} />
            <div style={{ display: "flex", height: 12, background: "#45C7FF" }} />
          </div>
        </div>
      </div>
    </>,
  );
}
