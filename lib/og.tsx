import { ImageResponse } from "next/og";
import type { ReactNode } from "react";
import { MARK_CELLS } from "@/components/BrandMark";

export const OG_SIZE = { width: 1200, height: 630 };

// Satori draws without CSS, so it can't read the theme's variables: these
// mirror the tokens in app/globals.css and must change with them.
export const OG = {
  page: "#08080a",
  surface: "#121215",
  sunken: "#0c0c0f",
  line: "#222228",
  lineStrong: "#2f2f37",
  ink: "#f4f4f6",
  ink2: "#a3a3ad",
  muted: "#6d6d78",
  accent: "#d8f542",
  alive: "#3ddc84",
  dead: "#ff5c63",
  violet: "#a98bff",
  series: ["#d8f542", "#a98bff", "#3ddc84", "#ff9f43", "#ff6fae", "#38d5f2"],
};

type Tone = "ink" | "accent" | "alive" | "dead" | "violet";

const fonts = new Map<number, Promise<ArrayBuffer | null>>();

// Google Fonts serves TrueType to a plain fetch, which is what Satori reads.
// A failed fetch falls back to the bundled sans rather than failing the image.
function geistMono(weight: 400 | 700) {
  if (!fonts.has(weight)) {
    fonts.set(
      weight,
      fetch(
        `https://fonts.googleapis.com/css2?family=Geist+Mono:wght@${weight}`,
      )
        .then((r) => r.text())
        .then((css) => {
          const url = css.match(
            /src: url\((.+?)\) format\('(?:opentype|truetype)'\)/,
          )?.[1];
          if (!url) throw new Error("no font url");
          return fetch(url).then((r) => r.arrayBuffer());
        })
        .catch(() => {
          fonts.delete(weight);
          return null;
        }),
    );
  }
  return fonts.get(weight)!;
}

export async function ogImage({
  eyebrow,
  value,
  tone = "ink",
  insight,
  visual,
}: {
  eyebrow: string;
  value: string;
  tone?: Tone;
  insight?: string;
  visual?: ReactNode;
}) {
  const [regular, bold] = await Promise.all([geistMono(400), geistMono(700)]);
  const loaded = [
    regular && {
      name: "Geist Mono",
      data: regular,
      weight: 400 as const,
      style: "normal" as const,
    },
    bold && {
      name: "Geist Mono",
      data: bold,
      weight: 700 as const,
      style: "normal" as const,
    },
  ].filter((f) => !!f);
  const size = value.length > 18 ? 76 : value.length > 12 ? 96 : 120;

  return new ImageResponse(
    <div
      style={{
        width: "100%",
        height: "100%",
        display: "flex",
        background: OG.page,
        padding: 40,
        fontFamily: "Geist Mono",
        color: OG.ink,
      }}
    >
      <div
        style={{
          display: "flex",
          flex: 1,
          background: OG.surface,
          border: `2px solid ${OG.line}`,
          padding: 12,
        }}
      >
        <div
          style={{
            display: "flex",
            flex: 1,
            flexDirection: "column",
            justifyContent: "space-between",
            background: OG.sunken,
            border: `2px solid ${OG.lineStrong}`,
            padding: "40px 52px",
          }}
        >
          <div
            style={{
              display: "flex",
              alignItems: "center",
              gap: 16,
              fontSize: 26,
              color: OG.ink2,
              letterSpacing: 2,
              textTransform: "uppercase",
            }}
          >
            <div style={{ width: 14, height: 14, background: OG.accent }} />
            {eyebrow}
          </div>

          <div style={{ display: "flex", flexDirection: "column", gap: 18 }}>
            <div
              style={{
                display: "flex",
                fontSize: size,
                fontWeight: 700,
                lineHeight: 1,
                letterSpacing: -2,
                color: OG[tone],
              }}
            >
              {value}
            </div>
            {insight && (
              <div style={{ display: "flex", fontSize: 34, color: OG.ink2 }}>
                {insight}
              </div>
            )}
          </div>

          {visual ?? <div style={{ display: "flex", height: 0 }} />}

          <div
            style={{
              display: "flex",
              justifyContent: "space-between",
              alignItems: "center",
              borderTop: `2px solid ${OG.line}`,
              paddingTop: 22,
              fontSize: 24,
              color: OG.muted,
            }}
          >
            <div style={{ display: "flex", alignItems: "center", gap: 12 }}>
              <svg
                width={18}
                height={24}
                viewBox="0 0 6 8"
                fill={OG.accent}
                shapeRendering="crispEdges"
              >
                {MARK_CELLS.map(([x, y]) => (
                  <rect key={`${x}-${y}`} x={x} y={y} width="1" height="1" />
                ))}
              </svg>
              <span style={{ color: OG.accent, fontWeight: 700 }}>Solvive</span>
              <span>Who survives on Solana</span>
            </div>
            <div style={{ display: "flex", gap: 10 }}>
              <span>Source:</span>
              <span style={{ color: OG.ink2 }}>CoinGecko</span>
            </div>
          </div>
        </div>
      </div>
    </div>,
    { ...OG_SIZE, fonts: loaded.length ? loaded : undefined },
  );
}

export function OgShareBar({
  slices,
}: {
  slices: { label: string; share: number }[];
}) {
  return (
    <div style={{ display: "flex", flexDirection: "column", gap: 14 }}>
      <div style={{ display: "flex", height: 28, background: OG.lineStrong }}>
        {slices.map((s, i) => (
          <div
            key={s.label}
            style={{
              width: `${s.share * 100}%`,
              background: OG.series[i % OG.series.length],
              borderRight: `3px solid ${OG.sunken}`,
            }}
          />
        ))}
      </div>
      <div style={{ display: "flex", gap: 28, fontSize: 22, color: OG.ink2 }}>
        {slices.slice(0, 4).map((s, i) => (
          <div
            key={s.label}
            style={{ display: "flex", alignItems: "center", gap: 10 }}
          >
            <div
              style={{
                width: 14,
                height: 14,
                background: OG.series[i % OG.series.length],
              }}
            />
            {`${s.label} ${(s.share * 100).toFixed(0)}%`}
          </div>
        ))}
      </div>
    </div>
  );
}

export function OgSeasonBar({ index }: { index: number }) {
  const fill = index >= 75 ? OG.alive : index <= 25 ? OG.violet : OG.accent;
  return (
    <div style={{ display: "flex", flexDirection: "column", gap: 12 }}>
      <div
        style={{
          display: "flex",
          position: "relative",
          height: 28,
          background: OG.lineStrong,
        }}
      >
        <div style={{ width: `${index}%`, background: fill }} />
        {[25, 75].map((v) => (
          <div
            key={v}
            style={{
              position: "absolute",
              left: `${v}%`,
              top: -6,
              bottom: -6,
              width: 3,
              background: OG.ink2,
            }}
          />
        ))}
      </div>
      <div
        style={{
          display: "flex",
          position: "relative",
          height: 28,
          fontSize: 22,
          color: OG.muted,
        }}
      >
        <span style={{ position: "absolute", left: 0, color: OG.violet }}>
          SOL season
        </span>
        <span style={{ position: "absolute", left: "23.5%" }}>25</span>
        <span style={{ position: "absolute", left: "73.5%" }}>75</span>
        <span style={{ position: "absolute", right: 0, color: OG.accent }}>
          Memecoin season
        </span>
      </div>
    </div>
  );
}

export type OgCard = Parameters<typeof ogImage>[0];

// A share preview should never 500: when the metric can't load, the link
// still unfurls with the brand card.
export async function ogFor(build: () => Promise<OgCard>) {
  try {
    return await ogImage(await build());
  } catch {
    return ogImage({
      eyebrow: "Solana metrics",
      value: "Solvive",
      tone: "accent",
      insight: "Who survives on Solana",
    });
  }
}
