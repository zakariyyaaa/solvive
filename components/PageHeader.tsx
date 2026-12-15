import type { CSSProperties, ReactNode } from "react";
import { Eyebrow } from "./Card";
import { Attribution } from "@/components/Attribution";

export function PageHeader({
  eyebrow,
  title,
  children,
  aside,
}: {
  eyebrow: string;
  title: ReactNode;
  children?: ReactNode;
  aside?: ReactNode;
}) {
  return (
    <div className="flex flex-wrap items-end justify-between gap-4 pt-2 pb-5">
      <div className="max-w-3xl">
        <Eyebrow>{eyebrow}</Eyebrow>
        <h1 className="mt-2 text-3xl leading-tight font-semibold tracking-tight md:text-4xl">
          {title}
        </h1>
        {children && (
          <div className="text-ink-secondary mt-3 text-sm">{children}</div>
        )}
      </div>
      <div className="flex flex-col items-start gap-3 sm:items-end">
        {aside}
        <Attribution />
      </div>
    </div>
  );
}

export function Stat({
  label,
  value,
  note,
}: {
  label: string;
  value: ReactNode;
  note?: ReactNode;
}) {
  return (
    <div className="bg-surface border-line rounded-card shadow-card flex flex-col gap-1 border p-3">
      <p className="text-ink-secondary text-sm">{label}</p>
      <p className="truncate font-mono text-2xl font-semibold tracking-tight">
        {value}
      </p>
      {note && <p className="text-ink-muted text-xs">{note}</p>}
    </div>
  );
}

// The order the 3×3 loader lights its pixels: round the ring, centre last.
const PIXEL_ORDER = [0, 1, 2, 5, 8, 7, 6, 3, 4];

export function Pending({ label }: { label: string }) {
  return (
    <div
      role="status"
      className="bg-surface border-line rounded-card text-ink-secondary flex h-64 flex-col items-center justify-center gap-4 border text-sm"
    >
      <span className="grid grid-cols-3 gap-1" aria-hidden>
        {PIXEL_ORDER.map((_, cell) => (
          <span
            key={cell}
            className="anim-pixel bg-accent size-2.5"
            style={{ "--i": PIXEL_ORDER.indexOf(cell) } as CSSProperties}
          />
        ))}
      </span>
      <span className="font-mono text-xs tracking-wider uppercase">
        {label.replace(/…$/, "")}
        <span className="anim-caret text-accent">_</span>
      </span>
    </div>
  );
}

export function Unavailable({ error }: { error: unknown }) {
  return (
    <div className="bg-dead-soft text-dead rounded-2xl px-5 py-3 text-sm">
      Couldn&apos;t load this metric from CoinGecko:{" "}
      {error instanceof Error ? error.message.slice(0, 160) : String(error)}
    </div>
  );
}
