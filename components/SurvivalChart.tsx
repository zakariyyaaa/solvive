import type { LaunchpadReport } from "@/lib/report";
import { COHORT_DAYS } from "@/lib/launchpads";
import { pct } from "@/lib/format";

const W = 640;
const H = 280;
const PAD = { top: 16, right: 24, bottom: 32, left: 44 };

export const SERIES = [
  "series-1",
  "series-2",
  "series-3",
  "series-4",
  "series-5",
] as const;

function niceMax(v: number) {
  const steps = [0.05, 0.1, 0.2, 0.25, 0.5, 0.75, 1];
  return steps.find((s) => s >= v * 1.1) ?? 1;
}

export function SurvivalChart({
  launchpads,
  selectedDay,
}: {
  launchpads: LaunchpadReport[];
  selectedDay: number;
}) {
  const rows = launchpads.filter((l) => l.cohorts.length);
  const max = niceMax(
    Math.max(0.01, ...rows.flatMap((l) => l.cohorts.map((c) => c.aliveRate))),
  );
  const x = (i: number) =>
    PAD.left + (i * (W - PAD.left - PAD.right)) / (COHORT_DAYS.length - 1);
  const y = (rate: number) =>
    PAD.top + (1 - rate / max) * (H - PAD.top - PAD.bottom);
  const ticks = [0, 0.25, 0.5, 0.75, 1].map((f) => f * max);
  const selectedIndex = COHORT_DAYS.indexOf(
    selectedDay as (typeof COHORT_DAYS)[number],
  );

  return (
    <div>
      <svg
        viewBox={`0 0 ${W} ${H}`}
        className="w-full"
        role="img"
        aria-label="Share of tokens still alive by days since launch"
      >
        {ticks.map((t) => (
          <g key={t}>
            <line
              x1={PAD.left}
              x2={W - PAD.right}
              y1={y(t)}
              y2={y(t)}
              stroke="var(--color-line)"
            />
            <text
              x={PAD.left - 8}
              y={y(t) + 4}
              textAnchor="end"
              className="fill-ink-muted text-xs"
            >
              {pct(t)}
            </text>
          </g>
        ))}
        {selectedIndex >= 0 && (
          <rect
            x={x(selectedIndex) - 18}
            y={PAD.top}
            width={36}
            height={H - PAD.top - PAD.bottom}
            rx={10}
            fill="var(--color-accent-soft)"
          />
        )}
        {COHORT_DAYS.map((d, i) => (
          <text
            key={d}
            x={x(i)}
            y={H - 8}
            textAnchor="middle"
            className="fill-ink-muted text-xs"
          >
            Day {d}
          </text>
        ))}
        {rows.map((l) => {
          const color = `var(--color-${SERIES[launchpads.indexOf(l) % SERIES.length]})`;
          const pts = l.cohorts.map((c, i) => [x(i), y(c.aliveRate)] as const);
          return (
            <g key={l.dex}>
              <polyline
                points={pts.map((p) => p.join(",")).join(" ")}
                fill="none"
                stroke={color}
                strokeWidth={2.5}
                strokeLinejoin="round"
                strokeLinecap="round"
              />
              {l.cohorts.map((c, i) => (
                <circle
                  key={c.days}
                  cx={pts[i][0]}
                  cy={pts[i][1]}
                  r={4}
                  fill="var(--color-surface)"
                  stroke={color}
                  strokeWidth={2}
                >
                  <title>{`${l.name}, day ${c.days}: ${pct(c.aliveRate)} alive (${c.alive}/${c.sampled})`}</title>
                </circle>
              ))}
            </g>
          );
        })}
      </svg>
      <ul className="mt-3 flex flex-wrap gap-x-5 gap-y-2 text-sm">
        {launchpads.map((l, i) => (
          <li
            key={l.dex}
            className="text-ink-secondary flex items-center gap-2"
          >
            <span
              className="size-2.5"
              style={{
                background: `var(--color-${SERIES[i % SERIES.length]})`,
              }}
            />
            {l.name}
          </li>
        ))}
      </ul>
    </div>
  );
}
