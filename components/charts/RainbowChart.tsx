"use client";

import { useState, type MouseEvent } from "react";
import type { Rainbow } from "@/lib/metrics/rainbow";
import { BAND_EDGES, BANDS, bandFor } from "@/lib/rainbowBands";
import { usd } from "@/lib/format";

const W = 900;
const H = 380;
const PAD = { top: 16, right: 16, bottom: 28, left: 56 };

export function RainbowChart({
  rainbow,
  label,
  compact = false,
}: {
  rainbow: Rainbow;
  label: string;
  compact?: boolean;
}) {
  const step = Math.max(
    1,
    Math.floor(rainbow.points.length / (compact ? 120 : 420)),
  );
  const pts = rainbow.points.filter(
    (_, i) => i % step === 0 || i === rainbow.points.length - 1,
  );
  const edge = (trend: number, z: number) =>
    trend * Math.exp(z * rainbow.sigma);
  const outer = [-2.2, ...BAND_EDGES, 2.2];

  const lo = Math.log(
    Math.min(...pts.map((p) => Math.min(p.price, edge(p.trend, outer[0])))),
  );
  const hi = Math.log(
    Math.max(
      ...pts.map((p) => Math.max(p.price, edge(p.trend, outer.at(-1)!))),
    ),
  );
  const t0 = pts[0].t;
  const t1 = pts.at(-1)!.t;
  const h = compact ? 160 : H;
  const pad = compact ? { top: 4, right: 4, bottom: 4, left: 4 } : PAD;
  // Server and browser Math.log/exp can differ in the last digit, which
  // breaks hydration; a tenth of a pixel is all the SVG needs.
  const round = (n: number) => Math.round(n * 10) / 10;
  const x = (t: number) =>
    round(pad.left + ((t - t0) / (t1 - t0)) * (W - pad.left - pad.right));
  const y = (v: number) =>
    round(
      pad.top +
        (1 - (Math.log(v) - lo) / (hi - lo)) * (h - pad.top - pad.bottom),
    );

  const bandPath = (zLow: number, zHigh: number) => {
    const top = pts.map((p) => `${x(p.t)},${y(edge(p.trend, zHigh))}`);
    const bottom = [...pts]
      .reverse()
      .map((p) => `${x(p.t)},${y(edge(p.trend, zLow))}`);
    return `M${top.join("L")}L${bottom.join("L")}Z`;
  };
  const ticks = [0.1, 1, 10, 100, 1e3, 1e4, 1e5, 1e6].filter(
    (v) => Math.log(v) >= lo && Math.log(v) <= hi,
  );
  const [hover, setHover] = useState<number | null>(null);
  const onMove = (e: MouseEvent<SVGSVGElement>) => {
    const box = e.currentTarget.getBoundingClientRect();
    const px = ((e.clientX - box.left) / box.width) * W;
    let best = 0;
    for (let i = 1; i < pts.length; i++)
      if (Math.abs(x(pts[i].t) - px) < Math.abs(x(pts[best].t) - px)) best = i;
    setHover(best);
  };
  const hp = hover == null ? null : pts[hover];
  const hb = hp
    ? BANDS[bandFor(Math.log(hp.price / hp.trend) / rainbow.sigma)]
    : null;
  const firstYear = new Date(t0).getUTCFullYear() + 1;
  const span = new Date(t1).getUTCFullYear() - firstYear + 1;
  const yearStep = span > 8 ? 2 : 1;
  const years = Array.from({ length: span }, (_, i) =>
    Date.UTC(firstYear + i, 0, 1),
  ).filter((t, i) => t < t1 && i % yearStep === 0);

  return (
    <div className="relative">
      <svg
        viewBox={`0 0 ${W} ${h}`}
        className="w-full"
        role="img"
        aria-label={`${label} price against its log-trend rainbow bands`}
        onMouseMove={compact ? undefined : onMove}
        onMouseLeave={() => setHover(null)}
      >
        {BANDS.map((b, i) => (
          <path
            key={b.label}
            d={bandPath(outer[i], outer[i + 1])}
            fill={`var(--color-${b.colour})`}
            opacity={0.22}
          />
        ))}
        {!compact &&
          ticks.map((v) => (
            <g key={v}>
              <line
                x1={pad.left}
                x2={W - pad.right}
                y1={y(v)}
                y2={y(v)}
                stroke="var(--color-line)"
              />
              <text
                x={pad.left - 8}
                y={y(v) + 4}
                textAnchor="end"
                className="fill-ink-muted text-xs"
              >
                {usd(v)}
              </text>
            </g>
          ))}
        {!compact &&
          years.map((t) => (
            <text
              key={t}
              x={x(t)}
              y={h - 8}
              textAnchor="middle"
              className="fill-ink-muted text-xs"
            >
              {new Date(t).getUTCFullYear()}
            </text>
          ))}
        <polyline
          points={pts.map((p) => `${x(p.t)},${y(p.price)}`).join(" ")}
          fill="none"
          stroke="var(--color-ink)"
          strokeWidth={compact ? 1.5 : 2}
          strokeLinejoin="round"
        />
        <circle
          cx={x(t1)}
          cy={y(pts.at(-1)!.price)}
          r={compact ? 3 : 5}
          fill="var(--color-accent)"
          stroke="var(--color-surface)"
          strokeWidth={2}
        />
        {hp && (
          <g className="pointer-events-none">
            <line
              x1={x(hp.t)}
              x2={x(hp.t)}
              y1={pad.top}
              y2={h - pad.bottom}
              stroke="var(--color-ink-muted)"
              strokeDasharray="3 3"
            />
            <circle
              cx={x(hp.t)}
              cy={y(hp.price)}
              r={4}
              fill="var(--color-ink)"
              stroke="var(--color-surface)"
              strokeWidth={2}
            />
          </g>
        )}
      </svg>
      {hp && hb && (
        <div
          className="bg-surface-sunken border-line-strong pointer-events-none absolute top-2 z-10 flex flex-col gap-1.5 border px-3 py-2 font-mono text-xs whitespace-nowrap"
          style={
            x(hp.t) / W > 0.6
              ? { right: `${(1 - x(hp.t) / W) * 100 + 1}%` }
              : { left: `${(x(hp.t) / W) * 100 + 1}%` }
          }
        >
          <span className="text-ink-muted">
            {new Date(hp.t).toLocaleDateString("en-US", {
              day: "numeric",
              month: "short",
              year: "numeric",
              timeZone: "UTC",
            })}
          </span>
          <span className="text-ink text-sm">{usd(hp.price)}</span>
          <span className="text-ink-secondary flex items-center gap-1.5">
            <span
              className="size-2"
              style={{ background: `var(--color-${hb.colour})` }}
            />
            {hb.label}
          </span>
        </div>
      )}
    </div>
  );
}
