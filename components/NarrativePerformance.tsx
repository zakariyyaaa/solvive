"use client";

import { useState } from "react";
import Link from "next/link";
import { Card, CardHeader, Segmented } from "./Card";
import { InfoTip } from "./InfoTip";
import { signedPct, usd } from "@/lib/format";
import type {
  NarrativePerformance as Data,
  Window,
} from "@/lib/metrics/narrativePerformance";

const WINDOWS: readonly Window[] = ["24h", "7d", "30d"];

const VERSUS = ["USD", "SOL", "BTC"] as const;
type Versus = (typeof VERSUS)[number];

const LABEL: Record<Window, string> = {
  "24h": "24H",
  "7d": "7D",
  "30d": "30D",
};

// Return against a benchmark: what the coin did measured in SOL or BTC, not in dollars.
function relative(r: number, base: number | null) {
  if (base == null) return r;
  return ((1 + r / 100) / (1 + base / 100) - 1) * 100;
}

export function NarrativePerformance({ data }: { data: Data }) {
  const [narrative, setNarrative] = useState(data.narratives[0]?.id ?? "");
  const [window, setWindow] = useState<Window>("7d");
  const [versus, setVersus] = useState<Versus>("USD");
  const current =
    data.narratives.find((n) => n.id === narrative) ?? data.narratives[0];
  if (!current) return null;

  const base = versus === "USD" ? null : data.benchmarks[versus][window];
  const bars = current.coins
    .flatMap((c) => {
      const r = c.change[window];
      return r == null ? [] : [{ ...c, value: relative(r, base) }];
    })
    .sort((a, b) => b.value - a.value);
  const hi = Math.max(0, ...bars.map((b) => b.value));
  const lo = Math.min(0, ...bars.map((b) => b.value));
  // Headroom above and below, so the value labels on the longest bars stay inside.
  const pad = (hi - lo || 1) * 0.12;
  const top = hi + pad;
  const span = top - (lo - pad);
  const zero = (top / span) * 100;
  const up = bars.filter((b) => b.value >= 0).length;

  return (
    <Card className="flex flex-col gap-5">
      <CardHeader
        eyebrow="Narrative performance"
        title={`${current.name}, ${LABEL[window]} vs ${versus}`}
      >
        <InfoTip>
          The largest Solana coins in each CoinGecko category, ranked by return.
          Against SOL or BTC, a bar shows how much more (or less) the coin made
          than simply holding SOL or BTC over the same window.
        </InfoTip>
      </CardHeader>

      <div
        className="flex flex-wrap gap-1.5"
        role="tablist"
        aria-label="Narrative"
      >
        {data.narratives.map((n) => (
          <button
            key={n.id}
            type="button"
            role="tab"
            aria-selected={n.id === current.id}
            onClick={() => setNarrative(n.id)}
            className={`px-3 py-1.5 text-sm transition-colors ${n.id === current.id ? "bg-accent text-ink-inverse font-semibold" : "bg-surface-pill text-ink-secondary hover:text-ink"}`}
          >
            {n.name}
          </button>
        ))}
      </div>

      <div className="flex flex-wrap items-center justify-between gap-3">
        <p className="text-ink-secondary text-sm">
          <span className="text-ink font-mono font-semibold">
            {up}/{bars.length}
          </span>{" "}
          {versus === "USD" ? "up" : `beat ${versus}`} over {LABEL[window]}
        </p>
        <div className="flex flex-wrap gap-2">
          <Segmented
            options={WINDOWS}
            value={window}
            onChange={setWindow}
            format={(w) => LABEL[w]}
            label="Window"
          />
          <Segmented
            options={VERSUS}
            value={versus}
            onChange={setVersus}
            label="Measured in"
          />
        </div>
      </div>

      <div className="overflow-x-auto">
        <ul className="group/list flex min-w-xl gap-2">
          {bars.map((b, i) => {
            const height = (Math.abs(b.value) / span) * 100;
            const positive = b.value >= 0;
            const usdMove = b.change[window]!;
            const side =
              i < 2
                ? "left-0"
                : i >= bars.length - 2
                  ? "right-0"
                  : "left-1/2 -translate-x-1/2";
            return (
              <li
                key={b.id}
                className="min-w-0 flex-1 transition-opacity group-hover/list:opacity-40 hover:opacity-100!"
              >
                <Link
                  href={`/token/${b.id}`}
                  className="group/bar flex flex-col items-center gap-2"
                >
                  <div className="relative h-56 w-full">
                    <span
                      className="bg-line-strong absolute inset-x-0 h-px"
                      style={{ top: `${zero}%` }}
                      aria-hidden
                    />
                    <span
                      className="group-hover/bar:bg-surface-pill absolute inset-0 transition-colors"
                      aria-hidden
                    />
                    <span
                      className={`absolute inset-x-1 transition-[filter] group-hover/bar:brightness-125 ${positive ? "bg-alive" : "bg-dead"}`}
                      style={
                        positive
                          ? { bottom: `${100 - zero}%`, height: `${height}%` }
                          : { top: `${zero}%`, height: `${height}%` }
                      }
                    />
                    <span
                      className={`absolute inset-x-0 text-center font-mono text-xs font-semibold ${positive ? "text-alive" : "text-dead"}`}
                      style={
                        positive
                          ? { bottom: `calc(${100 - zero + height}% + 4px)` }
                          : { top: `calc(${zero + height}% + 4px)` }
                      }
                    >
                      {signedPct(b.value, Math.abs(b.value) < 10 ? 1 : 0)}
                    </span>
                    <div
                      className={`bg-surface border-line-strong pointer-events-none invisible absolute top-0 z-10 w-44 border p-2.5 opacity-0 shadow-card transition-opacity group-hover/bar:visible group-hover/bar:opacity-100 ${side}`}
                      role="tooltip"
                    >
                      <p className="font-mono text-sm font-semibold">
                        {b.symbol}
                      </p>
                      <dl className="mt-2 flex flex-col gap-1 font-mono text-xs">
                        <TipRow
                          label={`${LABEL[window]}, USD`}
                          value={usdMove}
                        />
                        <TipRow
                          label="vs SOL"
                          value={relative(usdMove, data.benchmarks.SOL[window])}
                        />
                        <TipRow
                          label="vs BTC"
                          value={relative(usdMove, data.benchmarks.BTC[window])}
                        />
                        <div className="flex justify-between gap-3">
                          <dt className="text-ink-muted">Market cap</dt>
                          <dd>{usd(b.marketCap)}</dd>
                        </div>
                      </dl>
                    </div>
                  </div>
                  {/* eslint-disable-next-line @next/next/no-img-element -- CoinGecko image host */}
                  <img
                    src={b.image}
                    alt=""
                    className="group-hover/bar:border-accent size-8 border-2 border-transparent object-cover transition-colors"
                  />
                  <span className="group-hover/bar:text-accent max-w-full truncate font-mono text-xs font-semibold transition-colors">
                    {b.symbol}
                  </span>
                  <span className="text-ink-muted -mt-1 font-mono text-xs">
                    {usd(b.marketCap)}
                  </span>
                </Link>
              </li>
            );
          })}
        </ul>
      </div>
    </Card>
  );
}

function TipRow({ label, value }: { label: string; value: number }) {
  return (
    <div className="flex justify-between gap-3">
      <dt className="text-ink-muted">{label}</dt>
      <dd className={value >= 0 ? "text-alive" : "text-dead"}>
        {signedPct(value, 1)}
      </dd>
    </div>
  );
}
