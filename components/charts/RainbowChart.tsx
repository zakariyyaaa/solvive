import { BAND_EDGES, BANDS, type Rainbow } from "@/lib/metrics/rainbow";
import { usd } from "@/lib/format";

const W = 900;
const H = 380;
const PAD = { top: 16, right: 16, bottom: 28, left: 56 };

export function RainbowChart({ rainbow, compact = false }: { rainbow: Rainbow; compact?: boolean }) {
  const step = Math.max(1, Math.floor(rainbow.points.length / (compact ? 120 : 420)));
  const pts = rainbow.points.filter((_, i) => i % step === 0 || i === rainbow.points.length - 1);
  const edge = (trend: number, z: number) => trend * Math.exp(z * rainbow.sigma);
  const outer = [-2.2, ...BAND_EDGES, 2.2];

  const lo = Math.log(Math.min(...pts.map((p) => Math.min(p.price, edge(p.trend, outer[0])))));
  const hi = Math.log(Math.max(...pts.map((p) => Math.max(p.price, edge(p.trend, outer.at(-1)!)))));
  const t0 = pts[0].t;
  const t1 = pts.at(-1)!.t;
  const h = compact ? 160 : H;
  const pad = compact ? { top: 4, right: 4, bottom: 4, left: 4 } : PAD;
  const x = (t: number) => pad.left + ((t - t0) / (t1 - t0)) * (W - pad.left - pad.right);
  const y = (v: number) => pad.top + (1 - (Math.log(v) - lo) / (hi - lo)) * (h - pad.top - pad.bottom);

  const bandPath = (zLow: number, zHigh: number) => {
    const top = pts.map((p) => `${x(p.t)},${y(edge(p.trend, zHigh))}`);
    const bottom = [...pts].reverse().map((p) => `${x(p.t)},${y(edge(p.trend, zLow))}`);
    return `M${top.join("L")}L${bottom.join("L")}Z`;
  };
  const ticks = [1, 10, 100, 1000].filter((v) => Math.log(v) >= lo && Math.log(v) <= hi);
  const years = Array.from({ length: 10 }, (_, i) => Date.UTC(2020 + i, 0, 1)).filter((t) => t > t0 && t < t1);

  return (
    <svg viewBox={`0 0 ${W} ${h}`} className="w-full" role="img" aria-label="SOL price against its log-trend rainbow bands">
      {BANDS.map((b, i) => (
        <path key={b.label} d={bandPath(outer[i], outer[i + 1])} fill={`var(--color-${b.colour})`} opacity={0.22} />
      ))}
      {!compact &&
        ticks.map((v) => (
          <g key={v}>
            <line x1={pad.left} x2={W - pad.right} y1={y(v)} y2={y(v)} stroke="var(--color-line)" />
            <text x={pad.left - 8} y={y(v) + 4} textAnchor="end" className="fill-ink-muted text-xs">
              {usd(v)}
            </text>
          </g>
        ))}
      {!compact &&
        years.map((t) => (
          <text key={t} x={x(t)} y={h - 8} textAnchor="middle" className="fill-ink-muted text-xs">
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
      <circle cx={x(t1)} cy={y(pts.at(-1)!.price)} r={compact ? 3 : 5} fill="var(--color-accent)" stroke="var(--color-surface)" strokeWidth={2} />
    </svg>
  );
}
