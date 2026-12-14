"use client";

import { useState } from "react";

type Cell = { label: string; display: string; level: number };

const R = 10;
const W = Math.sqrt(3) * R;
// Wider than tall, to suit a card.
const SQUASH = 1.8;
// Empty hexes around the data, so the map reads as one shape.
const RIM = 0.3;

// One hue, brighter is hotter.
const LEVELS = [12, 30, 52, 76, 100].map(
  (p) =>
    `color-mix(in srgb, var(--color-accent) ${p}%, var(--color-surface-pill))`,
);

function corners(x: number, y: number, r: number) {
  return Array.from({ length: 6 }, (_, k) => {
    const a = (Math.PI / 180) * (60 * k - 30);
    return `${(x + r * Math.cos(a)).toFixed(2)},${(y + r * Math.sin(a)).toFixed(2)}`;
  }).join(" ");
}

// Hex centres nearest the middle first, so the largest caps sit at the centre.
function layout(count: number) {
  const side = Math.ceil(Math.sqrt(count * (1 + RIM))) + 6;
  const cells = [];
  for (let row = -side; row <= side; row++)
    for (let col = -side; col <= side; col++) {
      const x = col * W + (row & 1 ? W / 2 : 0);
      const y = row * 1.5 * R;
      cells.push({ x, y, d: Math.hypot(x, y * SQUASH) });
    }
  return cells
    .sort((a, b) => a.d - b.d)
    .slice(0, Math.round(count * (1 + RIM)));
}

export function HexMap({
  cells: data,
  label,
  scale,
}: {
  cells: Cell[];
  label: string;
  scale: [string, string];
}) {
  const [hover, setHover] = useState<number | null>(null);
  const cells = layout(data.length);
  const xs = cells.map((c) => c.x);
  const ys = cells.map((c) => c.y);
  const minX = Math.min(...xs) - W / 2;
  const minY = Math.min(...ys) - R;
  const vw = Math.max(...xs) + W / 2 - minX;
  const vh = Math.max(...ys) + R - minY;
  const active = hover == null ? null : data[hover];

  return (
    <div className="flex flex-col gap-3">
      <div className="relative">
        <svg
          viewBox={`${minX} ${minY} ${vw} ${vh}`}
          className="block h-auto w-full"
          role="img"
          aria-label={label}
          onMouseLeave={() => setHover(null)}
        >
          {cells.map((c, i) => {
            const t = data[i];
            return (
              <polygon
                key={i}
                points={corners(c.x, c.y, R * 0.92)}
                fill={t ? LEVELS[t.level] : "var(--color-surface)"}
                stroke={hover === i ? "var(--color-ink)" : "transparent"}
                strokeWidth={1.5}
                vectorEffect="non-scaling-stroke"
                onMouseEnter={t ? () => setHover(i) : undefined}
              >
                {t && <title>{`${t.label} ${t.display}`}</title>}
              </polygon>
            );
          })}
        </svg>
        {active && hover != null && (
          <div
            className="bg-surface-pill border-line-strong pointer-events-none absolute z-10 flex -translate-x-1/2 -translate-y-full items-center gap-2 border px-2.5 py-1.5 text-xs whitespace-nowrap"
            style={{
              left: `${((cells[hover].x - minX) / vw) * 100}%`,
              top: `${((cells[hover].y - R - minY) / vh) * 100}%`,
            }}
          >
            <span
              className="size-2"
              style={{ background: LEVELS[active.level] }}
            />
            <span className="font-semibold">{active.label}</span>
            <span className="text-ink-secondary font-mono">
              {active.display}
            </span>
          </div>
        )}
      </div>
      <div className="text-ink-muted flex items-center gap-1.5 font-mono text-xs">
        <span>{scale[0]}</span>
        {LEVELS.map((fill) => (
          <span
            key={fill}
            className="h-2 flex-1"
            style={{ background: fill }}
          />
        ))}
        <span>{scale[1]}</span>
      </div>
    </div>
  );
}
