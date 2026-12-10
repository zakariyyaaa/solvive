"use client";

import { useState } from "react";
import { Segmented } from "./Card";
import type { PriceRange, SolPrice } from "@/lib/metrics/solPrice";

const RANGES: PriceRange[] = ["1D", "7D", "1M"];

const fullUsd = new Intl.NumberFormat("en-US", { style: "currency", currency: "USD", minimumFractionDigits: 2 });
const compactUsd = new Intl.NumberFormat("en-US", {
  style: "currency",
  currency: "USD",
  notation: "compact",
  maximumFractionDigits: 2,
});
const signed = (n: number, digits = 2) => `${n > 0 ? "+" : ""}${n.toFixed(digits)}%`;

// Labels are formatted in UTC so the server render and the browser agree.
function timeLabel(t: number, range: PriceRange) {
  const d = new Date(t);
  if (range === "1D") return d.toLocaleTimeString("en-GB", { hour: "2-digit", minute: "2-digit", timeZone: "UTC" });
  return d.toLocaleDateString("en-US", { month: "short", day: "numeric", timeZone: "UTC" });
}

function niceTicks(min: number, max: number, count = 5) {
  const raw = (max - min) / count;
  const mag = 10 ** Math.floor(Math.log10(raw));
  const step = [1, 2, 2.5, 5, 10].map((m) => m * mag).find((s) => s >= raw) ?? raw;
  const ticks: number[] = [];
  for (let v = Math.ceil(min / step) * step; v <= max; v += step) ticks.push(v);
  return ticks;
}

function PriceChart({ points, range, up }: { points: [number, number][]; range: PriceRange; up: boolean }) {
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
  const line = points.map(([t, v], i) => `${i ? "L" : "M"}${x(t).toFixed(1)},${y(v).toFixed(1)}`).join("");
  const last = points.at(-1)!;
  const colour = up ? "var(--color-alive)" : "var(--color-dead)";
  const ticks = niceTicks(min, max);
  const labelIdx = [0.08, 0.27, 0.46, 0.65, 0.84].map((f) => Math.round(f * (points.length - 1)));

  return (
    <div className="relative mt-4 flex min-h-64 flex-1 flex-col pr-16 pb-6">
      <div className="relative flex-1">
        <svg viewBox={`0 0 ${W} ${H}`} preserveAspectRatio="none" className="absolute inset-0 size-full overflow-visible">
          <defs>
            <linearGradient id="sol-area" x1="0" x2="0" y1="0" y2="1">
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
          <path d={`${line}L${W},${H}L0,${H}Z`} fill="url(#sol-area)" />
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
          <path d={line} fill="none" stroke={colour} strokeWidth="2" strokeLinejoin="round" vectorEffect="non-scaling-stroke" />
        </svg>
        <span
          className="absolute size-3 -translate-x-1/2 -translate-y-1/2"
          style={{ left: "100%", top: `${(y(last[1]) / H) * 100}%` }}
        >
          <span className="absolute inset-0 animate-ping rounded-full opacity-60" style={{ background: colour }} />
          <span className="border-surface absolute inset-0 rounded-full border-2" style={{ background: colour }} />
        </span>
        {ticks.map((v) => (
          <span
            key={v}
            className="text-ink-muted absolute left-full ml-3 -translate-y-1/2 font-mono text-xs"
            style={{ top: `${(y(v) / H) * 100}%` }}
          >
            {compactUsd.format(v)}
          </span>
        ))}
      </div>
      {labelIdx.map((i) => (
        <span
          key={i}
          className="text-ink-muted absolute bottom-0 -translate-x-1/2 font-mono text-xs"
          style={{ left: `calc((100% - 4rem) * ${(x(points[i][0]) / W).toFixed(4)})` }}
        >
          {timeLabel(points[i][0], range)}
        </span>
      ))}
    </div>
  );
}

export function SolPriceCard({ data, className = "" }: { data: SolPrice; className?: string }) {
  const [range, setRange] = useState<PriceRange>("1D");
  const points = data.history[range];
  const rangeChange = ((points.at(-1)![1] - points[0][1]) / points[0][1]) * 100;
  const stats = [
    { label: "7d %", value: signed(data.change7d), tone: data.change7d },
    { label: "Market cap", value: compactUsd.format(data.marketCap) },
    { label: "Volume (24h)", value: compactUsd.format(data.volume24h) },
    { label: "Dominance", value: `${data.dominance.toFixed(2)}%` },
    { label: "From ATH", value: signed(data.fromAth, 1), tone: data.fromAth },
  ];

  return (
    <section className={`bg-surface border-line rounded-card flex flex-col border p-5 ${className}`}>
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-3">
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img src={data.image} alt="" className="size-9 rounded-full" />
          <p className="text-lg font-medium">
            Solana <span className="text-ink-muted ml-1">SOL</span>
          </p>
        </div>
        <div className="flex items-center gap-4">
          <span className="text-ink-secondary flex items-center gap-2 text-sm">
            <span className="bg-alive size-2 rounded-full" />
            Live
          </span>
          <Segmented options={RANGES} value={range} onChange={setRange} label="Chart range" />
        </div>
      </div>

      <div className="mt-3 flex flex-wrap items-baseline gap-x-3 gap-y-1">
        <p className="font-mono text-4xl font-semibold tracking-tight">{fullUsd.format(data.price)}</p>
        <p className={`font-mono text-base ${data.change24h >= 0 ? "text-alive" : "text-dead"}`}>
          {data.change24h >= 0 ? "▲" : "▼"} {Math.abs(data.change24h).toFixed(2)}%
          <span className="text-ink-muted ml-2 font-sans">24h</span>
        </p>
      </div>

      <dl className="divide-line mt-4 grid grid-cols-2 gap-y-3 sm:grid-cols-5 sm:divide-x">
        {stats.map((s) => (
          <div key={s.label} className="px-0 sm:px-4 sm:first:pl-0">
            <dt className="text-ink-muted text-sm">{s.label}</dt>
            <dd
              className={`mt-0.5 font-mono text-base ${s.tone === undefined ? "" : s.tone >= 0 ? "text-alive" : "text-dead"}`}
            >
              {s.value}
            </dd>
          </div>
        ))}
      </dl>

      <PriceChart points={points} range={range} up={rangeChange >= 0} />
    </section>
  );
}
