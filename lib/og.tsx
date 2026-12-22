import { ImageResponse } from "next/og";

export const OG_SIZE = { width: 1200, height: 630 };

/**
 * Social preview card, drawn at build time.
 * Served from routes named `og.png`: GitHub Pages picks the file type from the extension,
 * and Next's own `opengraph-image` convention exports a file without one.
 */
export function ogCard({ eyebrow, title, footer }: { eyebrow: string; title: string; footer: string }) {
  const bars = [8, 22, 48, 74, 92, 100, 94, 80, 64, 50, 38, 29, 22, 17, 13, 10, 8, 6, 5, 4];
  return new ImageResponse(
    (
      <div
        style={{
          width: "100%",
          height: "100%",
          display: "flex",
          flexDirection: "column",
          justifyContent: "space-between",
          background: "#17171c",
          color: "#ffffff",
          padding: "72px 80px",
          fontFamily: "sans-serif",
        }}
      >
        <div style={{ display: "flex", alignItems: "center", gap: 14, fontSize: 24, color: "rgba(255,255,255,0.6)" }}>
          <div style={{ width: 12, height: 12, borderRadius: 12, background: "#ff7759" }} />
          {eyebrow}
        </div>

        <div style={{ display: "flex", fontSize: title.length > 52 ? 66 : 76, lineHeight: 1.04, letterSpacing: -2, maxWidth: 980 }}>
          {title.replace("₂", "2") /* the built-in font has no subscript two */}
        </div>

        <div style={{ display: "flex", alignItems: "flex-end", justifyContent: "space-between", gap: 60 }}>
          <div style={{ display: "flex", maxWidth: 640, fontSize: 26, lineHeight: 1.35, color: "rgba(255,255,255,0.65)" }}>{footer}</div>
          <div style={{ display: "flex", alignItems: "flex-end", gap: 5, height: 110 }}>
            {bars.map((h, i) => (
              <div
                key={i}
                style={{ width: 12, height: h, borderRadius: 2, background: i >= 12 ? "#ff7759" : "rgba(255,255,255,0.25)" }}
              />
            ))}
          </div>
        </div>
      </div>
    ),
    OG_SIZE
  );
}
