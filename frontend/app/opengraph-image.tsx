import { ImageResponse } from "next/og";

// Imagen que aparece al compartir cualquier página en WhatsApp, LinkedIn, X o Slack.
export const alt = "Capital Fourge · Simulador de inversión con dinero ficticio y precios reales";
export const size = { width: 1200, height: 630 };
export const contentType = "image/png";

const GOLD = "#d9b45a";
const GOLD_HI = "#f3dc9b";

// Curva de ejemplo para el fondo (determinista).
const POINTS = Array.from({ length: 40 }, (_, i) => {
  const y = 470 - i * 6 - Math.sin(i * 0.7) * 26 - Math.sin(i * 0.23) * 40;
  return `${80 + i * 27},${Math.round(y)}`;
}).join(" ");

export default function OpengraphImage() {
  return new ImageResponse(
    (
      <div
        style={{
          width: "100%",
          height: "100%",
          display: "flex",
          flexDirection: "column",
          justifyContent: "space-between",
          padding: "64px 72px",
          backgroundColor: "#05070d",
          backgroundImage: "radial-gradient(circle at 85% 0%, rgba(217,180,90,0.22), rgba(5,7,13,0) 55%)",
          color: "white",
          fontFamily: "sans-serif",
          position: "relative",
        }}
      >
        <svg width="1200" height="630" viewBox="0 0 1200 630" style={{ position: "absolute", top: 0, left: 0 }}>
          <polyline points={POINTS} fill="none" stroke={GOLD} strokeOpacity="0.35" strokeWidth="4" />
        </svg>

        <div style={{ display: "flex", alignItems: "center", gap: 18 }}>
          <div
            style={{
              width: 64,
              height: 64,
              borderRadius: 16,
              display: "flex",
              alignItems: "center",
              justifyContent: "center",
              background: `linear-gradient(135deg, ${GOLD}, ${GOLD_HI})`,
              color: "#05070d",
              fontSize: 34,
              fontWeight: 800,
            }}
          >
            CF
          </div>
          <div style={{ fontSize: 34, fontWeight: 700, letterSpacing: 4 }}>CAPITAL FOURGE</div>
        </div>

        <div style={{ display: "flex", flexDirection: "column", gap: 18 }}>
          <div style={{ fontSize: 66, fontWeight: 800, lineHeight: 1.05, maxWidth: 900 }}>
            Aprende a invertir sin arriesgar tu dinero
          </div>
          <div style={{ fontSize: 30, color: "#9aa4b8", maxWidth: 900 }}>
            Portafolios con dinero ficticio y precios reales: acciones, ETF, cripto, divisas y materias primas.
          </div>
        </div>

        <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", fontSize: 26 }}>
          <div style={{ color: GOLD_HI }}>capitalfourge.com</div>
          <div style={{ color: "#9aa4b8" }}>by Fourge</div>
        </div>
      </div>
    ),
    size
  );
}
