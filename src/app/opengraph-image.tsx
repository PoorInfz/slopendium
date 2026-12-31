import { defaultDictionary } from "@/lib/i18n";
import { PADS } from "@/lib/brand";
import { OG_SIZE, OgBrand, renderOg } from "@/lib/og";

export const size = OG_SIZE;
export const contentType = "image/png";
export const dynamic = "force-dynamic";

// Texto fijo: al compilar no hay .env, así que aquí no se puede leer APP_NAME.
export const alt = defaultDictionary.site.slogan;

export default function SiteImage() {
  return renderOg(
    <div style={{ display: "flex", width: "100%", alignItems: "center", justifyContent: "space-between", padding: 72 }}>
      <div style={{ display: "flex", flexDirection: "column", width: 620, gap: 44 }}>
        <OgBrand size={58} />
        <div style={{ fontFamily: "Bricolage", fontSize: 70, lineHeight: 1.02, letterSpacing: "-0.03em" }}>
          {defaultDictionary.site.slogan}
        </div>
      </div>
      <div style={{ display: "flex", flexWrap: "wrap", width: 376, gap: 16 }}>
        {PADS.map((pad) => (
          <div
            key={pad.id}
            style={{
              display: "flex",
              width: 180,
              height: 180,
              borderRadius: 34,
              background: pad.fill,
              alignItems: "center",
              justifyContent: "center",
            }}
          >
            <svg width="110" height="110" viewBox="0 0 24 24">
              <path fill="#121114" d={pad.glyph || "M0 0"} />
            </svg>
          </div>
        ))}
      </div>
    </div>,
  );
}
