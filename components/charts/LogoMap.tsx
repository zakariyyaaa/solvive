"use client";

import { useEffect, useRef, useState } from "react";
import Link from "next/link";
import { signedPct } from "@/lib/format";

export type LogoPoint = {
  key: string;
  href: string;
  image: string;
  symbol: string;
  change: number;
};

// Logos may overlap by a quarter, so a crowd near SOL stays a cluster, not a column.
const OVERLAP = 0.75;
const TICKS = [-90, -75, -50, -25, 0, 25, 50, 100, 200, 300, 500, 1000, 2000];

// Returns are placed by growth multiple, so a halving sits as far left of zero as a
// doubling sits right, and one +300% runner doesn't crush everyone else into a corner.
const toX = (pct: number) => Math.log(Math.max(1 + pct / 100, 0.01));

// Each logo takes the lane nearest the axis whose last logo is far enough left,
// alternating above and below, like a beeswarm.
function lanes(xs: number[], minGap: number) {
  const order = xs.map((x, i) => ({ x, i })).sort((a, b) => a.x - b.x);
  const lastInLane = new Map<number, number>();
  const lane: number[] = new Array(xs.length);
  for (const { x, i } of order) {
    for (let k = 0; ; k++) {
      const l = k === 0 ? 0 : k % 2 ? (k + 1) / 2 : -k / 2;
      const last = lastInLane.get(l);
      if (last == null || x - last >= minGap) {
        lastInLane.set(l, x);
        lane[i] = l;
        break;
      }
    }
  }
  return lane;
}

export function LogoMap({
  points,
  baseline,
  baselineLabel,
}: {
  points: LogoPoint[];
  baseline: number;
  baselineLabel: string;
}) {
  const ref = useRef<HTMLDivElement>(null);
  const [width, setWidth] = useState(900);
  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    const ro = new ResizeObserver(([e]) => setWidth(e.contentRect.width));
    ro.observe(el);
    return () => ro.disconnect();
  }, []);

  const values = [...points.map((p) => p.change), baseline];
  const lo = toX(Math.min(...values));
  const hi = toX(Math.max(...values));
  const pad = (hi - lo) * 0.04 || 0.1;
  const min = lo - pad;
  const max = hi + pad;
  const SIZE = width < 520 ? 20 : 28;
  const usable = Math.max(width - SIZE, 1);
  const px = (pct: number) => ((toX(pct) - min) / (max - min)) * usable;

  const xs = points.map((p) => px(p.change));
  const lane = lanes(xs, SIZE * OVERLAP);
  const top = Math.max(0, ...lane.map((l) => -l));
  const bottom = Math.max(0, ...lane.map((l) => l));
  const row = SIZE * OVERLAP;
  const axisY = top * row + SIZE / 2 + 24;
  const height = axisY + bottom * row + SIZE / 2 + 8;
  const solX = px(baseline) + SIZE / 2;
  const ticks = TICKS.filter((t) => toX(t) >= min && toX(t) <= max);

  return (
    <div ref={ref} className="flex flex-col gap-2">
      <div className="relative" style={{ height }}>
        <span
          className="bg-dead-soft absolute inset-y-0 left-0 opacity-50"
          style={{ width: solX }}
          aria-hidden
        />
        <span
          className="bg-alive-soft absolute inset-y-0 right-0 opacity-50"
          style={{ left: solX }}
          aria-hidden
        />
        <span
          className="bg-line-strong absolute inset-x-0 h-px"
          style={{ top: axisY }}
          aria-hidden
        />
        <span
          className="border-ink-secondary absolute inset-y-0 border-l border-dashed"
          style={{ left: solX }}
          aria-hidden
        />
        <span
          className="bg-surface text-ink-secondary absolute top-0 -translate-x-1/2 px-1.5 font-mono text-xs whitespace-nowrap"
          style={{ left: solX }}
        >
          {baselineLabel}
        </span>
        {points.map((p, i) => {
          const beats = p.change >= baseline;
          return (
            <Link
              key={p.key}
              href={p.href}
              title={`${p.symbol} ${signedPct(p.change)}, ${signedPct(p.change - baseline)} vs SOL`}
              className={`group absolute block rounded-full border-2 transition-transform hover:z-10 hover:scale-150 ${beats ? "border-alive" : "border-dead"}`}
              style={{
                left: xs[i],
                top: axisY + lane[i] * row - SIZE / 2,
                width: SIZE,
                height: SIZE,
              }}
            >
              {/* eslint-disable-next-line @next/next/no-img-element -- CoinGecko image host */}
              <img
                src={p.image}
                alt={p.symbol}
                className="bg-surface-pill size-full rounded-full object-cover"
              />
            </Link>
          );
        })}
      </div>
      <div className="text-ink-muted relative h-4 font-mono text-xs">
        {ticks.map((t) => (
          <span
            key={t}
            className="absolute -translate-x-1/2"
            style={{ left: px(t) + SIZE / 2 }}
          >
            {t > 0 ? `+${t}` : t}%
          </span>
        ))}
      </div>
      <div className="text-ink-muted flex justify-between text-xs">
        <span className="text-dead">Behind SOL</span>
        <span className="text-alive">Beating SOL</span>
      </div>
    </div>
  );
}
