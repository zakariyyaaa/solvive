import type { ReactNode } from "react";
import { Eyebrow } from "./Card";

export function PageHeader({ eyebrow, title, children, aside }: { eyebrow: string; title: ReactNode; children?: ReactNode; aside?: ReactNode }) {
  return (
    <div className="flex flex-wrap items-end justify-between gap-4 pt-2">
      <div className="max-w-3xl">
        <Eyebrow>{eyebrow}</Eyebrow>
        <h1 className="mt-2 text-3xl leading-tight font-semibold tracking-tight md:text-4xl">{title}</h1>
        {children && <div className="text-ink-secondary mt-2 text-sm">{children}</div>}
      </div>
      {aside}
    </div>
  );
}

export function Stat({ label, value, note }: { label: string; value: ReactNode; note?: ReactNode }) {
  return (
    <div className="bg-surface border-line rounded-card shadow-card flex flex-col gap-1 border p-5">
      <p className="text-ink-secondary text-sm">{label}</p>
      <p className="truncate font-mono text-2xl font-semibold tracking-tight">{value}</p>
      {note && <p className="text-ink-muted text-xs">{note}</p>}
    </div>
  );
}

export function Pending({ label }: { label: string }) {
  return (
    <div className="bg-surface border-line rounded-card text-ink-secondary flex h-64 items-center justify-center border text-sm">
      {label}
    </div>
  );
}

export function Unavailable({ error }: { error: unknown }) {
  return (
    <div className="bg-dead-soft text-dead rounded-2xl px-5 py-3 text-sm">
      Couldn&apos;t load this metric from CoinGecko: {error instanceof Error ? error.message.slice(0, 160) : String(error)}
    </div>
  );
}
