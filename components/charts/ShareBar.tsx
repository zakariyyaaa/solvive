"use client";

import { useState } from "react";

type Part = { key: string; share: number; colour: string; label: string };

const dim = (active: string | null, key: string) =>
  active && active !== key ? "opacity-25" : "";

export function ShareBar({
  parts,
  active: controlled,
  onActive,
}: {
  parts: Part[];
  active?: string | null;
  onActive?: (key: string | null) => void;
}) {
  const [own, setOwn] = useState<string | null>(null);
  const active = controlled === undefined ? own : controlled;
  const set = onActive ?? setOwn;

  return (
    <div onMouseLeave={() => set(null)}>
      <div className="blocks flex h-3 w-full">
        {parts.map((p) => (
          <span
            key={p.key}
            onMouseEnter={() => set(p.key)}
            className={`transition-opacity ${dim(active, p.key)}`}
            style={{
              width: `${p.share * 100}%`,
              background: `var(--color-${p.colour})`,
            }}
          />
        ))}
      </div>
      <ul className="mt-3 flex flex-wrap gap-x-4 gap-y-1.5 text-xs">
        {parts.map((p) => (
          <li
            key={p.key}
            onMouseEnter={() => set(p.key)}
            className={`flex cursor-default items-center gap-1.5 transition-opacity ${dim(active, p.key)} ${active === p.key ? "text-ink" : "text-ink-secondary"}`}
          >
            <span
              className="size-2"
              style={{ background: `var(--color-${p.colour})` }}
            />
            {p.label}{" "}
            <span className="text-ink font-mono font-medium">
              {(p.share * 100).toFixed(1)}%
            </span>
          </li>
        ))}
      </ul>
    </div>
  );
}

// Rows share one hover, so a narrative lights up in both "now" and "then".
export function ShareBars({
  rows,
}: {
  rows: { label: string; parts: Part[] }[];
}) {
  const [active, setActive] = useState<string | null>(null);
  return (
    <div className="flex flex-col gap-5">
      {rows.map((r) => (
        <div key={r.label}>
          <p className="text-ink-muted mb-2 text-xs">{r.label}</p>
          <ShareBar parts={r.parts} active={active} onActive={setActive} />
        </div>
      ))}
    </div>
  );
}
