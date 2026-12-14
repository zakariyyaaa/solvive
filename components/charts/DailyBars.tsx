"use client";

import type React from "react";

import { useState } from "react";
import { Segmented } from "../Card";
import { usd } from "@/lib/format";

const RANGES = ["1H", "12H", "24H"] as const;
type Range = (typeof RANGES)[number];

// Window length and bar width: the source steps every 10 minutes, so the
// longer windows group steps into wider bars to stay readable.
const WINDOW: Record<Range, { hours: number; barMin: number }> = {
  "1H": { hours: 1, barMin: 10 },
  "12H": { hours: 12, barMin: 30 },
  "24H": { hours: 24, barMin: 60 },
};

const MIN = 60_000;

const time = (ms: number) =>
  new Date(ms).toLocaleTimeString("en-GB", {
    hour: "2-digit",
    minute: "2-digit",
    timeZone: "UTC",
  });

type Point = { t: number; usd: number };

function bucket(points: Point[], range: Range) {
  const { hours, barMin } = WINDOW[range];
  const end = points.at(-1)?.t ?? 0;
  const start = end - hours * 60 * MIN;
  const bars = new Map<number, Point>();
  for (const p of points) {
    if (p.t <= start) continue;
    const slot = Math.floor((end - p.t) / (barMin * MIN));
    // A rolling total: the latest reading in each slot stands for it.
    const seen = bars.get(slot);
    if (!seen || p.t > seen.t) bars.set(slot, p);
  }
  return [...bars.values()].sort((a, b) => a.t - b.t);
}

// The headline follows the hovered bar; at rest it shows the live 24h figure.
export function VolumeBars({
  live,
  rolling,
}: {
  live: number;
  rolling: Point[];
}) {
  const [range, setRange] = useState<Range>("24H");
  const [hover, setHover] = useState<number | null>(null);
  const [switched, setSwitched] = useState(false);
  const bars = bucket(rolling, range);
  const max = Math.max(...bars.map((b) => b.usd), 1);
  const avg = bars.reduce((s, b) => s + b.usd, 0) / (bars.length || 1);
  const last = bars.length - 1;

  return (
    <>
      <div className="flex flex-wrap items-center justify-between gap-3">
        <span className="font-mono text-4xl font-semibold tracking-tight tabular-nums">
          {usd(hover == null ? live : bars[hover].usd)}
        </span>
        <Segmented
          options={RANGES}
          value={range}
          label="Timeframe"
          onChange={(r) => {
            setRange(r);
            setHover(null);
            setSwitched(true);
          }}
        />
      </div>
      <div className="mt-auto flex flex-col gap-2">
        <span className="text-ink-muted text-xs tracking-wider uppercase">
          {hover == null
            ? `24H vol · last ${range}`
            : `${time(bars[hover].t)} UTC`}
        </span>
        <div
          className="relative flex h-24 items-end gap-1"
          onMouseLeave={() => setHover(null)}
          role="img"
          aria-label={`PumpSwap rolling 24h volume over the last ${range}`}
        >
          {bars.map((b, i) => (
            <span
              key={`${range}-${b.t}`}
              onMouseEnter={() => setHover(i)}
              className={`${switched ? "anim-swap" : "anim-grow-up"} min-w-0 flex-1 transition-colors ${
                i === hover || (hover == null && i === last)
                  ? "bg-accent"
                  : "bg-accent/20"
              }`}
              style={
                {
                  height: `${Math.max((b.usd / max) * 100, 2)}%`,
                  "--i": last - i,
                } as React.CSSProperties
              }
            />
          ))}
          <span
            className="anim-slide border-ink-muted pointer-events-none absolute inset-x-0 border-t border-dashed"
            style={{ bottom: `${(avg / max) * 100}%` }}
          />
        </div>
        <div className="text-ink-muted flex justify-between font-mono text-xs">
          <span>{bars[0] && time(bars[0].t)}</span>
          <span>{bars[last] && time(bars[last].t)} UTC</span>
        </div>
      </div>
    </>
  );
}
