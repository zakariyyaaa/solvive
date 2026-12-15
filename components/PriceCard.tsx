"use client";

import { useState } from "react";
import { Segmented } from "./Card";
import type { CoinPrice, PriceRange } from "@/lib/metrics/coinPrice";
import { Trend } from "./Trend";

const fullUsd = new Intl.NumberFormat("en-US", {
  style: "currency",
  currency: "USD",
  minimumFractionDigits: 2,
});
const compactUsd = new Intl.NumberFormat("en-US", {
  style: "currency",
  currency: "USD",
  notation: "compact",
  maximumFractionDigits: 2,
});

// Sub-cent tokens would all read $0.00 with fixed decimals, so they keep significant digits instead.
const smallUsd = new Intl.NumberFormat("en-US", {
  style: "currency",
  currency: "USD",
  maximumSignificantDigits: 4,
});
const tickUsd = new Intl.NumberFormat("en-US", {
  style: "currency",
  currency: "USD",
  maximumSignificantDigits: 3,
});
const priceLabel = (n: number) =>
  n >= 1 ? fullUsd.format(n) : smallUsd.format(n);
// Hover reads a market cap as $435.9K, a price with its significant digits.
const pointLabel = (n: number) =>
  n >= 10_000 ? compactUsd.format(n) : priceLabel(n);
const axisLabel = (n: number) =>
  n >= 1 ? compactUsd.format(n) : tickUsd.format(n);

// Labels are formatted in UTC so the server render and the browser agree.
function timeLabel(t: number, intraday: boolean) {
  const d = new Date(t);
  if (intraday)
    return d.toLocaleTimeString("en-GB", {
      hour: "2-digit",
      minute: "2-digit",
      timeZone: "UTC",
    });
  return d.toLocaleDateString("en-US", {
    month: "short",
    day: "numeric",
    timeZone: "UTC",
  });
}

function hoverLabel(t: number) {
  return new Date(t).toLocaleString("en-US", {
    month: "short",
    day: "numeric",
    hour: "2-digit",
    minute: "2-digit",
    hourCycle: "h23",
    timeZone: "UTC",
  });
}

function nearestIndex(points: [number, number][], t: number) {
  let best = 0;
  for (let i = 1; i < points.length; i++) {
    if (Math.abs(points[i][0] - t) < Math.abs(points[best][0] - t)) best = i;
  }
  return best;
}

function niceTicks(min: number, max: number, count = 5) {
  const raw = (max - min) / count;
  const mag = 10 ** Math.floor(Math.log10(raw));
  const step =
    [1, 2, 2.5, 5, 10].map((m) => m * mag).find((s) => s >= raw) ?? raw;
  const ticks: number[] = [];
  // Padding can push the floor below zero; a price or cap axis starts at $0.
  for (let v = Math.max(0, Math.ceil(min / step) * step); v <= max; v += step)
    ticks.push(v);
  return ticks;
}

function PriceChart({
  points,
  range,
  up,
}: {
  points: [number, number][];
  range: PriceRange;
  up: boolean;
}) {
  const intraday = points.at(-1)![0] - points[0][0] < 2 * 86_400_000;
  const W = 1000;
  const H = 300;
  const prices = points.map((p) => p[1]);
  const lo = Math.min(...prices);
  const hi = Math.max(...prices);
  const pad = (hi - lo) * 0.12 || hi * 0.01;
  const min = lo - pad;
  const max = hi + pad;
  const t0 = points[0][0];
  const t1 = points.at(-1)![0];
  const x = (t: number) => ((t - t0) / (t1 - t0)) * W;
  const y = (v: number) => H - ((v - min) / (max - min)) * H;
  const line = points
    .map(([t, v], i) => `${i ? "L" : "M"}${x(t).toFixed(1)},${y(v).toFixed(1)}`)
    .join("");
  const last = points.at(-1)!;
  const colour = up ? "var(--color-alive)" : "var(--color-dead)";
  const ticks = niceTicks(min, max);
  // Axis labels hang off the right edge in text-xs mono (about 0.45rem a character), so reserve room for the longest.
  const labelRoom = `${Math.max(...ticks.map((v) => axisLabel(v).length), 4) * 0.45 + 0.75}rem`;
  const labelIdx = [0.08, 0.27, 0.46, 0.65, 0.84].map((f) =>
    Math.round(f * (points.length - 1)),
  );
  const [hover, setHover] = useState<number | null>(null);
  const hovered = hover === null ? null : points[hover];
  const hoverX = hovered ? x(hovered[0]) / W : 0;

  return (
    <div
      className="relative mt-3 flex min-h-40 flex-1 flex-col pb-5"
      style={{ paddingRight: labelRoom }}
    >
      <div className="relative flex-1">
        <svg
          viewBox={`0 0 ${W} ${H}`}
          preserveAspectRatio="none"
          className="absolute inset-0 size-full overflow-visible"
        >
          <defs>
            <linearGradient id="price-area" x1="0" x2="0" y1="0" y2="1">
              <stop offset="0%" stopColor={colour} stopOpacity="0.32" />
              <stop offset="100%" stopColor={colour} stopOpacity="0" />
            </linearGradient>
          </defs>
          {ticks.map((v) => (
            <line
              key={v}
              x1="0"
              x2={W}
              y1={y(v)}
              y2={y(v)}
              stroke="var(--color-line-strong)"
              strokeDasharray="4 5"
              vectorEffect="non-scaling-stroke"
            />
          ))}
          <g key={range} className="anim-reveal">
            <path d={`${line}L${W},${H}L0,${H}Z`} fill="url(#price-area)" />
            <line
              x1="0"
              x2={W}
              y1={y(last[1])}
              y2={y(last[1])}
              stroke={colour}
              strokeDasharray="2 3"
              opacity="0.7"
              vectorEffect="non-scaling-stroke"
            />
            <path
              d={line}
              fill="none"
              stroke={colour}
              strokeWidth="2"
              strokeLinejoin="round"
              vectorEffect="non-scaling-stroke"
            />
          </g>
        </svg>
        <span
          key={range}
          className="anim-arrive absolute size-3 -translate-x-1/2 -translate-y-1/2"
          style={{ left: "100%", top: `${(y(last[1]) / H) * 100}%` }}
        >
          <span
            className="absolute inset-0 animate-ping rounded-full opacity-60"
            style={{ background: colour }}
          />
          <span
            className="border-surface absolute inset-0 rounded-full border-2"
            style={{ background: colour }}
          />
        </span>
        {hovered && (
          <>
            <span
              className="bg-surface/70 pointer-events-none absolute inset-y-0 -right-1"
              style={{ left: `${hoverX * 100}%` }}
            />
            <span
              className="border-ink-muted pointer-events-none absolute inset-y-0 border-l border-dashed"
              style={{ left: `${hoverX * 100}%` }}
            />
            <span
              className="border-page pointer-events-none absolute size-2.5 -translate-x-1/2 -translate-y-1/2 rounded-full border-2"
              style={{
                left: `${hoverX * 100}%`,
                top: `${(y(hovered[1]) / H) * 100}%`,
                background: colour,
              }}
            />
            <div
              className="bg-surface-pill border-line-strong pointer-events-none absolute top-0 border px-2.5 py-1.5 whitespace-nowrap"
              style={{
                left: `${hoverX * 100}%`,
                transform: `translateX(${hoverX > 0.8 ? "calc(-100% - 8px)" : "8px"})`,
              }}
            >
              <p className="font-mono text-sm font-semibold">
                {pointLabel(hovered[1])}
              </p>
              <p className="text-ink-muted font-mono text-xs">
                {hoverLabel(hovered[0])} UTC
              </p>
            </div>
          </>
        )}
        <div
          className="absolute inset-0 cursor-crosshair"
          onPointerMove={(e) => {
            const box = e.currentTarget.getBoundingClientRect();
            const f = Math.min(
              1,
              Math.max(0, (e.clientX - box.left) / box.width),
            );
            setHover(nearestIndex(points, t0 + f * (t1 - t0)));
          }}
          onPointerLeave={() => setHover(null)}
        />
        {ticks.map((v) => (
          <span
            key={v}
            className="text-ink-muted absolute left-full ml-2 -translate-y-1/2 font-mono text-xs"
            style={{ top: `${(y(v) / H) * 100}%` }}
          >
            {axisLabel(v)}
          </span>
        ))}
      </div>
      {labelIdx.map((i) => (
        <span
          key={i}
          className="text-ink-muted absolute bottom-0 -translate-x-1/2 font-mono text-xs"
          style={{
            left: `calc((100% - 3rem) * ${(x(points[i][0]) / W).toFixed(4)})`,
          }}
        >
          {timeLabel(points[i][0], intraday)}
        </span>
      ))}
    </div>
  );
}

export function PriceCard({
  data,
  className = "",
}: {
  data: CoinPrice;
  className?: string;
}) {
  const [range, setRange] = useState<PriceRange>(data.ranges[0]);
  const points = data.history[range];
  const rangeChange = ((points.at(-1)![1] - points[0][1]) / points[0][1]) * 100;

  return (
    <section
      className={`bg-surface border-line rounded-card flex flex-col border p-3 ${className}`}
    >
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div className="flex flex-col gap-1">
          <p className="text-ink-muted text-xs font-medium tracking-wide uppercase">
            {data.metric === "cap" ? "Market cap" : "Price"}
          </p>
          <div className="flex flex-wrap items-baseline gap-x-2 gap-y-1">
            <p className="font-mono text-2xl font-semibold tracking-tight">
              {data.metric === "cap" && data.marketCap
                ? compactUsd.format(data.marketCap)
                : priceLabel(data.price)}
            </p>
            {data.change24h != null && (
              <p className="font-mono text-sm">
                <Trend up={data.change24h >= 0}>
                  {Math.abs(data.change24h).toFixed(2)}%
                </Trend>
                <span className="text-ink-muted ml-1.5 font-sans">24h</span>
              </p>
            )}
          </div>
          {data.metric === "cap" && (
            <p className="text-ink-muted font-mono text-xs">
              Price {priceLabel(data.price)}
            </p>
          )}
        </div>
        <Segmented
          options={data.ranges}
          value={range}
          onChange={setRange}
          label="Chart range"
        />
      </div>

      <PriceChart points={points} range={range} up={rangeChange >= 0} />
    </section>
  );
}
