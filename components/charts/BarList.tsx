import type { ReactNode } from "react";

export type Bar = { key: string; label: ReactNode; value: number; display: string; colour?: string; sub?: ReactNode };

// Horizontal bars; negative values grow left from a centre line when `diverging`.
export function BarList({ bars, diverging = false }: { bars: Bar[]; diverging?: boolean }) {
  const max = Math.max(...bars.map((b) => Math.abs(b.value)), 1e-9);
  return (
    <ul className="flex flex-col gap-2.5">
      {bars.map((b) => {
        const width = `${(Math.abs(b.value) / max) * (diverging ? 50 : 100)}%`;
        const colour = `var(--color-${b.colour ?? (b.value < 0 ? "dead" : "accent")})`;
        return (
          <li key={b.key} className="grid grid-cols-12 items-center gap-3 text-sm">
            <div className="col-span-4 min-w-0 truncate">{b.label}</div>
            <div className="bg-surface-sunken relative col-span-6 h-2.5 rounded-full">
              {diverging && <span className="bg-line-strong absolute inset-y-0 left-1/2 w-px" />}
              <span
                className="absolute inset-y-0 rounded-full"
                style={{
                  width,
                  background: colour,
                  left: diverging ? (b.value < 0 ? `calc(50% - ${width})` : "50%") : 0,
                }}
              />
            </div>
            <div className="col-span-2 text-right font-medium tabular-nums">{b.display}</div>
            {b.sub && <div className="text-ink-muted col-span-12 -mt-1.5 text-xs">{b.sub}</div>}
          </li>
        );
      })}
    </ul>
  );
}
