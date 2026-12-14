import type React from "react";
import { Logo } from "../Logo";
import { Trend } from "../Trend";

const c = (token: string) => `var(--color-${token})`;

export type Slice = {
  key: string;
  label: string;
  share: number;
  colour: string;
};

function Legend({ slices, digits = 1 }: { slices: Slice[]; digits?: number }) {
  return (
    <ul className="flex min-w-0 flex-col gap-1.5 text-xs">
      {slices.map((s) => (
        <li key={s.key} className="flex items-center gap-2">
          <span
            className="size-2 shrink-0 rounded-sm"
            style={{ background: c(s.colour) }}
          />
          <span className="text-ink-secondary min-w-0 flex-1 truncate">
            {s.label}
          </span>
          <span className="font-mono font-medium">
            {(s.share * 100).toFixed(digits)}%
          </span>
        </li>
      ))}
    </ul>
  );
}

function arcPoint(value: number, r: number, cx: number, cy: number) {
  const theta = Math.PI * (1 - value / 100);
  return [cx + r * Math.cos(theta), cy - r * Math.sin(theta)] as const;
}

const TICKS = Array.from({ length: 41 }, (_, i) => i * 2.5);

// Violet through the SOL-season zone, lime through the memecoin zone, blended in between.
function tickColour(v: number) {
  const lime = Math.min(Math.max((v - 25) / 50, 0), 1) * 100;
  return `color-mix(in oklab, ${c("accent")} ${lime}%, ${c("violet")})`;
}

// Half-circle dial: SOL-season zone on the left, memecoin-season zone on the right.
// Where the index flips label: SOL season at or below 25, memecoin season at 75+.
const SEASON_EDGES = [25, 75];

export function SeasonDial({ index }: { index: number }) {
  const cx = 100;
  const cy = 96;
  const r = 80;
  const [nx, ny] = arcPoint(index, r - 22, cx, cy);
  return (
    <div className="flex flex-col items-center">
      <svg
        viewBox="-12 -16 224 120"
        className="w-full max-w-60"
        role="img"
        aria-label={`Memecoin season index ${index} of 100`}
      >
        {TICKS.map((v) => {
          const [x0, y0] = arcPoint(v, r - 7, cx, cy);
          const [x1, y1] = arcPoint(v, r + 7, cx, cy);
          return (
            <line
              key={v}
              x1={x0}
              y1={y0}
              x2={x1}
              y2={y1}
              strokeWidth="3.5"
              style={{ stroke: v <= index ? tickColour(v) : c("line-strong") }}
            />
          );
        })}
        {SEASON_EDGES.map((v) => {
          const [x0, y0] = arcPoint(v, r - 12, cx, cy);
          const [x1, y1] = arcPoint(v, r + 11, cx, cy);
          const [tx, ty] = arcPoint(v, r + 20, cx, cy);
          return (
            <g key={v}>
              <line
                x1={x0}
                y1={y0}
                x2={x1}
                y2={y1}
                strokeWidth="1.5"
                style={{ stroke: c("ink-secondary") }}
              />
              <text
                x={tx}
                y={ty}
                textAnchor="middle"
                dominantBaseline="middle"
                className="font-mono"
                fontSize="10"
                style={{ fill: c("ink-secondary") }}
              >
                {v}
              </text>
            </g>
          );
        })}
        <line
          x1={cx}
          y1={cy}
          x2={nx}
          y2={ny}
          stroke={c("ink")}
          strokeWidth="3"
          strokeLinecap="round"
          className="anim-needle"
          style={
            {
              "--from": `${-index * 1.8}deg`,
              transformOrigin: `${cx}px ${cy}px`,
            } as React.CSSProperties
          }
        />
        <circle cx={cx} cy={cy} r="6" fill={c("ink")} />
      </svg>
      <div className="text-ink-muted mt-1 flex w-full max-w-60 justify-between font-mono text-xs">
        <span className="text-violet">SOL season ≤ 25</span>
        <span className="text-accent">Memecoins ≥ 75</span>
      </div>
    </div>
  );
}

export function Donut({
  slices,
  centre,
  caption,
}: {
  slices: Slice[];
  centre: string;
  caption: string;
}) {
  const r = 40;
  const circumference = 2 * Math.PI * r;
  const starts = slices.map(
    (_, i) =>
      slices.slice(0, i).reduce((sum, s) => sum + s.share, 0) * circumference,
  );
  return (
    <div className="flex items-center gap-5">
      <div className="relative size-28 shrink-0">
        <svg
          viewBox="0 0 100 100"
          className="size-full -rotate-90"
          role="img"
          aria-label={caption}
        >
          <circle
            cx="50"
            cy="50"
            r={r}
            fill="none"
            stroke={c("line")}
            strokeWidth="14"
          />
          <g className="anim-spin">
            {slices.map((s, i) => {
              const length = Math.max(s.share * circumference - 1.5, 0);
              return (
                <circle
                  key={s.key}
                  cx="50"
                  cy="50"
                  r={r}
                  fill="none"
                  stroke={c(s.colour)}
                  strokeWidth="14"
                  strokeDasharray={`${length} ${circumference - length}`}
                  strokeDashoffset={-starts[i]}
                />
              );
            })}
          </g>
        </svg>
        <div className="absolute inset-0 flex flex-col items-center justify-center">
          <span className="font-mono text-sm font-semibold">{centre}</span>
          <span className="text-ink-muted text-xs">{caption}</span>
        </div>
      </div>
      <div className="min-w-0 flex-1">
        <Legend slices={slices} />
      </div>
    </div>
  );
}

// Columns above or below a zero line, one per venue.
export function ZeroColumns({
  bars,
  caption = `${bars.length} venues`,
  legend = ["longs pay", "shorts pay"],
  showLabels = false,
}: {
  bars: { key: string; label: string; value: number; display: string }[];
  caption?: string;
  legend?: [string, string];
  showLabels?: boolean;
}) {
  const max = Math.max(...bars.map((b) => Math.abs(b.value)), 1e-9);
  return (
    <div>
      <div className="flex h-24 items-stretch gap-1.5">
        {bars.map((b, i) => {
          const h = `${(Math.abs(b.value) / max) * 100}%`;
          return (
            <div
              key={b.key}
              className="flex flex-1 flex-col"
              title={`${b.label}: ${b.display}`}
            >
              <div className="flex flex-1 items-end">
                {b.value > 0 && (
                  <span
                    className="anim-grow-up bg-alive w-full"
                    style={{ height: h, "--i": i } as React.CSSProperties}
                  />
                )}
              </div>
              <div className="bg-line-strong h-px" />
              <div className="flex flex-1 items-start">
                {b.value < 0 && (
                  <span
                    className="anim-grow-down bg-dead w-full"
                    style={{ height: h, "--i": i } as React.CSSProperties}
                  />
                )}
              </div>
            </div>
          );
        })}
      </div>
      {showLabels && (
        <div className="text-ink-muted mt-1.5 flex gap-1.5 font-mono text-xs">
          {bars.map((b) => (
            <span key={b.key} className="flex-1 truncate text-center">
              {b.label}
            </span>
          ))}
        </div>
      )}
      <div className="text-ink-muted mt-2 flex justify-between text-xs">
        <span>{caption}</span>
        <span className="flex gap-3">
          <Trend up>{legend[0]}</Trend>
          <Trend up={false}>{legend[1]}</Trend>
        </span>
      </div>
    </div>
  );
}

export function DeltaList({
  rows,
}: {
  rows: {
    key: string;
    label: string;
    colour: string;
    share: number;
    delta: number;
  }[];
}) {
  return (
    <div className="flex flex-col gap-4">
      <div
        className="flex h-2 gap-px overflow-hidden"
        role="img"
        aria-label="Market cap share by narrative"
      >
        {rows.map((r) => (
          <span
            key={r.key}
            className="anim-wipe h-full"
            style={{ flexGrow: r.share, background: c(r.colour) }}
          />
        ))}
      </div>
      <ul className="flex flex-col text-sm">
        <li className="text-ink-muted border-line flex items-center gap-2 border-b pb-2 text-xs tracking-wider uppercase">
          <span className="flex-1">Narrative</span>
          <span className="w-16 text-right">Share</span>
          <span className="w-16 text-right">7d</span>
        </li>
        {rows.map((r, i) => {
          const up = r.delta >= 0.0005;
          const down = r.delta <= -0.0005;
          return (
            <li
              key={r.key}
              className="anim-rise border-line flex items-center gap-2 border-b py-1.5 last:border-b-0"
              style={{ "--i": i } as React.CSSProperties}
            >
              <span
                className="size-2 shrink-0"
                style={{ background: c(r.colour) }}
              />
              <span className="min-w-0 flex-1 truncate">{r.label}</span>
              <span className="w-16 text-right font-mono text-xs">
                {(r.share * 100).toFixed(1)}%
              </span>
              <span className="w-16 text-right font-mono text-xs">
                {up || down ? (
                  <Trend up={up} className="justify-end">
                    {Math.abs(r.delta * 100).toFixed(1)}pt
                  </Trend>
                ) : (
                  <span className="text-ink-muted">flat</span>
                )}
              </span>
            </li>
          );
        })}
      </ul>
    </div>
  );
}

// Share alive by days since launch, x placed by actual day so the gaps are honest.
export function DecayCurve({
  points,
}: {
  points: { day: number; rate: number }[];
}) {
  const W = 300;
  const H = 90;
  const pad = 8;
  const maxDay = points.at(-1)!.day;
  const top = Math.max(...points.map((p) => p.rate), 0.01) * 1.25;
  const xy = points.map(
    (p) =>
      [
        pad + ((p.day - 1) / (maxDay - 1)) * (W - 2 * pad),
        H - pad - (p.rate / top) * (H - 2 * pad),
      ] as const,
  );
  const line = xy.map(([x, y], i) => `${i ? "L" : "M"} ${x} ${y}`).join(" ");
  return (
    <div>
      <svg
        viewBox={`0 0 ${W} ${H}`}
        className="w-full"
        role="img"
        aria-label="Share of launches alive by day"
      >
        <line
          x1={pad}
          x2={W - pad}
          y1={H - pad}
          y2={H - pad}
          stroke={c("line-strong")}
        />
        <g className="anim-wipe">
          <path
            d={`${line} L ${xy.at(-1)![0]} ${H - pad} L ${xy[0][0]} ${H - pad} Z`}
            fill={c("accent")}
            opacity="0.12"
          />
          <path d={line} fill="none" stroke={c("accent")} strokeWidth="2" />
          {xy.map(([x, y], i) => (
            <circle
              key={points[i].day}
              cx={x}
              cy={y}
              r="3.5"
              fill={c("surface-sunken")}
              stroke={c("accent")}
              strokeWidth="2"
            />
          ))}
        </g>
      </svg>
      <div className="relative mt-1 h-4 font-mono text-xs">
        {points.map((p, i) => (
          <span
            key={p.day}
            className="text-ink-muted absolute -translate-x-1/2"
            style={{ left: `${(xy[i][0] / W) * 100}%` }}
          >
            D{p.day}
          </span>
        ))}
      </div>
    </div>
  );
}

const signed = (n: number) => {
  const abs = Math.abs(n);
  const body =
    abs >= 1000
      ? `${(abs / 1000).toFixed(1)}K`
      : abs.toFixed(abs >= 100 ? 0 : 1);
  return `${n > 0 ? "+" : n < 0 ? "−" : ""}${body}%`;
};

export function MoverList({
  rows,
}: {
  rows: {
    key: string;
    label: string;
    sub: string;
    image?: string | null;
    change: number;
  }[];
}) {
  return (
    <ul className="flex flex-col text-sm">
      <li className="text-ink-muted border-line flex items-center gap-3 border-b pb-2 text-xs tracking-wider uppercase">
        <span className="w-4">#</span>
        <span className="flex-1">Pool</span>
        <span>24h</span>
      </li>
      {rows.map((r, i) => (
        <li
          key={r.key}
          className="anim-rise border-line flex items-center gap-3 border-b py-2 last:border-b-0"
          style={{ "--i": i } as React.CSSProperties}
        >
          <span className="text-ink-muted w-4 shrink-0 font-mono text-xs">
            {i + 1}
          </span>
          <Logo src={r.image} label={r.label} className="size-7" />
          <div className="min-w-0 flex-1">
            <p className="truncate font-semibold">{r.label}</p>
            <p className="text-ink-muted truncate text-xs">{r.sub}</p>
          </div>
          <Trend
            up={r.change >= 0}
            className="shrink-0 font-mono text-xs whitespace-nowrap"
          >
            {signed(r.change).replace(/^[+−]/, "")}
          </Trend>
        </li>
      ))}
    </ul>
  );
}

const count = (n: number) =>
  n >= 1000 ? `${(n / 1000).toFixed(1)}K` : String(n);

// One row per DEX. The bar grows from the centre line by the buy-minus-sell
// gap: right and green when buyers lead, left and red when sellers do.
export function SplitBars({
  rows,
}: {
  rows: { key: string; label: string; buys: number; sells: number }[];
}) {
  const nets = rows.map((r) => (r.buys - r.sells) / (r.buys + r.sells || 1));
  const span = Math.max(...nets.map(Math.abs), 0.05);
  return (
    <div className="flex flex-col font-mono text-xs">
      <div className="text-ink-muted border-line flex items-center gap-3 border-b pb-2 tracking-wider uppercase">
        <span className="w-24 shrink-0 font-sans">DEX</span>
        <span className="w-14 shrink-0 text-right">Trades</span>
        <span className="flex-1 text-center">Sells vs Buys</span>
        <span className="w-16 shrink-0 text-right">Net</span>
      </div>
      {rows.map((r, i) => {
        const net = nets[i];
        const width = `${(Math.abs(net) / span) * 100}%`;
        const style = { width, "--i": i } as React.CSSProperties;
        return (
          <div
            key={r.key}
            className="border-line flex items-center gap-3 border-b py-3 last:border-b-0"
          >
            <span className="text-ink w-24 shrink-0 truncate font-sans text-sm">
              {r.label}
            </span>
            <span className="text-ink-muted w-14 shrink-0 text-right">
              {count(r.buys + r.sells)}
            </span>
            <div className="flex h-3 flex-1">
              <div className="border-ink-muted flex flex-1 justify-end border-r">
                {net < 0 && (
                  <span
                    className="anim-wipe bg-dead block h-full"
                    style={style}
                  />
                )}
              </div>
              <div className="flex flex-1">
                {net > 0 && (
                  <span
                    className="anim-wipe bg-alive block h-full"
                    style={style}
                  />
                )}
              </div>
            </div>
            <Trend up={net >= 0} className="w-16 shrink-0 justify-end">
              {Math.abs(net * 100).toFixed(1)}pt
            </Trend>
          </div>
        );
      })}
    </div>
  );
}

export function AreaLine({
  values,
  labels,
}: {
  values: number[];
  labels: [string, string];
}) {
  const W = 300;
  const H = 90;
  const pad = 4;
  const min = Math.min(...values);
  const max = Math.max(...values);
  const xy = values.map(
    (v, i) =>
      [
        (i / (values.length - 1)) * W,
        H - pad - ((v - min) / (max - min || 1)) * (H - 2 * pad),
      ] as const,
  );
  const line = xy
    .map(([x, y], i) => `${i ? "L" : "M"}${x.toFixed(1)},${y.toFixed(1)}`)
    .join("");
  const up = values.at(-1)! >= values[0];
  const colour = c(up ? "alive" : "dead");
  return (
    <div>
      <svg
        viewBox={`0 0 ${W} ${H}`}
        preserveAspectRatio="none"
        className="h-24 w-full"
        role="img"
        aria-label="SOL priced in BTC, 30 days"
      >
        <line
          x1="0"
          x2={W}
          y1={xy[0][1]}
          y2={xy[0][1]}
          stroke={c("line-strong")}
          strokeDasharray="3 4"
          vectorEffect="non-scaling-stroke"
        />
        <g className="anim-wipe">
          <path d={`${line}L${W},${H}L0,${H}Z`} fill={colour} opacity="0.12" />
          <path
            d={line}
            fill="none"
            stroke={colour}
            strokeWidth="2"
            vectorEffect="non-scaling-stroke"
          />
        </g>
      </svg>
      <div className="text-ink-muted mt-1 flex justify-between font-mono text-xs">
        <span>{labels[0]}</span>
        <span>{labels[1]}</span>
      </div>
    </div>
  );
}
