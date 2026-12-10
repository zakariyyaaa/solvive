const c = (token: string) => `var(--color-${token})`;

export type Slice = { key: string; label: string; share: number; colour: string };

function Legend({ slices, digits = 1 }: { slices: Slice[]; digits?: number }) {
  return (
    <ul className="flex min-w-0 flex-col gap-1.5 text-xs">
      {slices.map((s) => (
        <li key={s.key} className="flex items-center gap-2">
          <span className="size-2 shrink-0 rounded-sm" style={{ background: c(s.colour) }} />
          <span className="text-ink-secondary min-w-0 flex-1 truncate">{s.label}</span>
          <span className="font-mono font-medium">{(s.share * 100).toFixed(digits)}%</span>
        </li>
      ))}
    </ul>
  );
}

function arcPoint(value: number, r: number, cx: number, cy: number) {
  const theta = Math.PI * (1 - value / 100);
  return [cx + r * Math.cos(theta), cy - r * Math.sin(theta)] as const;
}

function arc(from: number, to: number, r: number, cx: number, cy: number) {
  const [x0, y0] = arcPoint(from, r, cx, cy);
  const [x1, y1] = arcPoint(to, r, cx, cy);
  return `M ${x0} ${y0} A ${r} ${r} 0 0 1 ${x1} ${y1}`;
}

// Half-circle dial: SOL-season zone on the left, memecoin-season zone on the right.
export function SeasonDial({ index }: { index: number }) {
  const cx = 100;
  const cy = 96;
  const r = 80;
  const [nx, ny] = arcPoint(index, r - 22, cx, cy);
  return (
    <div className="flex flex-col items-center">
      <svg viewBox="0 0 200 104" className="w-full max-w-60" role="img" aria-label={`Memecoin season index ${index} of 100`}>
        <path d={arc(0, 100, r, cx, cy)} fill="none" stroke={c("line-strong")} strokeWidth="14" strokeDasharray="5 3" />
        <path d={arc(0, 25, r, cx, cy)} fill="none" stroke={c("violet")} strokeWidth="14" strokeDasharray="5 3" opacity="0.35" />
        <path d={arc(75, 100, r, cx, cy)} fill="none" stroke={c("alive")} strokeWidth="14" strokeDasharray="5 3" opacity="0.35" />
        <path d={arc(0, Math.max(index, 0.5), r, cx, cy)} fill="none" stroke={c("accent")} strokeWidth="14" strokeDasharray="5 3" />
        <line x1={cx} y1={cy} x2={nx} y2={ny} stroke={c("ink")} strokeWidth="3" strokeLinecap="round" />
        <circle cx={cx} cy={cy} r="6" fill={c("ink")} />
      </svg>
      <div className="text-ink-muted mt-1 flex w-full max-w-60 justify-between font-mono text-xs">
        <span>SOL season</span>
        <span>Memecoins</span>
      </div>
    </div>
  );
}

export function Donut({ slices, centre, caption }: { slices: Slice[]; centre: string; caption: string }) {
  const r = 40;
  const circumference = 2 * Math.PI * r;
  const starts = slices.map((_, i) => slices.slice(0, i).reduce((sum, s) => sum + s.share, 0) * circumference);
  return (
    <div className="flex items-center gap-5">
      <div className="relative size-28 shrink-0">
        <svg viewBox="0 0 100 100" className="size-full -rotate-90" role="img" aria-label={caption}>
          <circle cx="50" cy="50" r={r} fill="none" stroke={c("line")} strokeWidth="14" />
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

// 10×10 grid, one cell per percent, so concentration reads as area.
export function Waffle({ slices }: { slices: Slice[] }) {
  const raw = slices.map((s) => s.share * 100);
  const counts = raw.map(Math.floor);
  const order = raw.map((v, i) => [v - Math.floor(v), i] as const).sort((a, b) => b[0] - a[0]);
  for (let k = 0; counts.reduce((a, b) => a + b, 0) < 100; k++) counts[order[k % order.length][1]]++;
  const cells = counts.flatMap((n, i) => Array.from({ length: n }, () => slices[i].colour));
  return (
    <div className="flex items-center gap-5">
      <div className="grid size-28 shrink-0 grid-cols-10 grid-rows-10 gap-0.5" role="img" aria-label="Share of treasury SOL by company">
        {cells.map((colour, i) => (
          <span key={i} className="rounded-xs" style={{ background: c(colour) }} />
        ))}
      </div>
      <div className="min-w-0 flex-1">
        <Legend slices={slices} digits={0} />
      </div>
    </div>
  );
}

// Columns above or below a zero line, one per venue.
export function ZeroColumns({ bars }: { bars: { key: string; label: string; value: number; display: string }[] }) {
  const max = Math.max(...bars.map((b) => Math.abs(b.value)), 1e-9);
  return (
    <div>
      <div className="flex h-24 items-stretch gap-1.5">
        {bars.map((b) => {
          const h = `${(Math.abs(b.value) / max) * 100}%`;
          return (
            <div key={b.key} className="flex flex-1 flex-col" title={`${b.label}: ${b.display}`}>
              <div className="flex flex-1 items-end">
                {b.value > 0 && <span className="bg-alive w-full rounded-t-sm" style={{ height: h }} />}
              </div>
              <div className="bg-line-strong h-px" />
              <div className="flex flex-1 items-start">
                {b.value < 0 && <span className="bg-dead w-full rounded-b-sm" style={{ height: h }} />}
              </div>
            </div>
          );
        })}
      </div>
      <div className="text-ink-muted mt-2 flex justify-between text-xs">
        <span>{bars.length} venues</span>
        <span className="flex gap-3">
          <span className="text-alive">▲ longs pay</span>
          <span className="text-dead">▼ shorts pay</span>
        </span>
      </div>
    </div>
  );
}

export function DeltaList({ rows }: { rows: { key: string; label: string; colour: string; share: number; delta: number }[] }) {
  return (
    <ul className="flex flex-col gap-1.5 text-sm">
      {rows.map((r) => {
        const up = r.delta >= 0.0005;
        const down = r.delta <= -0.0005;
        return (
          <li key={r.key} className="flex items-center gap-2">
            <span className="size-2 shrink-0 rounded-sm" style={{ background: c(r.colour) }} />
            <span className="min-w-0 flex-1 truncate">{r.label}</span>
            <span className="text-ink-secondary font-mono text-xs">{(r.share * 100).toFixed(1)}%</span>
            <span
              className={`w-20 shrink-0 rounded-md px-1.5 py-0.5 text-right font-mono text-xs whitespace-nowrap ${
                up ? "bg-alive-soft text-alive" : down ? "bg-dead-soft text-dead" : "bg-surface-pill text-ink-muted"
              }`}
            >
              {up ? "▲" : down ? "▼" : "·"} {Math.abs(r.delta * 100).toFixed(1)}pt
            </span>
          </li>
        );
      })}
    </ul>
  );
}

// Share alive by days since launch, x placed by actual day so the gaps are honest.
export function DecayCurve({ points }: { points: { day: number; rate: number }[] }) {
  const W = 300;
  const H = 90;
  const pad = 8;
  const maxDay = points.at(-1)!.day;
  const top = Math.max(...points.map((p) => p.rate), 0.01) * 1.25;
  const xy = points.map((p) => [pad + ((p.day - 1) / (maxDay - 1)) * (W - 2 * pad), H - pad - (p.rate / top) * (H - 2 * pad)] as const);
  const line = xy.map(([x, y], i) => `${i ? "L" : "M"} ${x} ${y}`).join(" ");
  return (
    <div>
      <svg viewBox={`0 0 ${W} ${H}`} className="w-full" role="img" aria-label="Share of launches alive by day">
        <path d={`${line} L ${xy.at(-1)![0]} ${H - pad} L ${xy[0][0]} ${H - pad} Z`} fill={c("accent")} opacity="0.12" />
        <line x1={pad} x2={W - pad} y1={H - pad} y2={H - pad} stroke={c("line-strong")} />
        <path d={line} fill="none" stroke={c("accent")} strokeWidth="2" />
        {xy.map(([x, y], i) => (
          <circle key={points[i].day} cx={x} cy={y} r="3.5" fill={c("surface-sunken")} stroke={c("accent")} strokeWidth="2" />
        ))}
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
