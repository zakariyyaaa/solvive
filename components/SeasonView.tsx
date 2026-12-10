"use client";

import { useState } from "react";
import type { MemecoinSeason } from "@/lib/metrics/memecoinSeason";
import { signedPct } from "@/lib/format";
import { Card, CardHeader, Segmented } from "./Card";
import { BarList } from "./charts/BarList";
import { PageHeader, Stat } from "./PageHeader";

export function SeasonGauge({ index }: { index: number }) {
  return (
    <div>
      <div className="relative h-3 rounded-full" style={{ background: "linear-gradient(90deg, var(--color-sol-purple), var(--color-line-strong) 50%, var(--color-sol-green))" }}>
        <span
          className="border-surface bg-ink absolute top-1/2 size-5 -translate-x-1/2 -translate-y-1/2 rounded-full border-4"
          style={{ left: `${index}%` }}
        />
      </div>
      <div className="text-ink-muted mt-2 flex justify-between text-xs">
        <span>SOL season ≤ 25</span>
        <span>Memecoin season ≥ 75</span>
      </div>
    </div>
  );
}

export function SeasonView({ d30, d7 }: { d30: MemecoinSeason; d7: MemecoinSeason }) {
  const [window, setWindow] = useState<"30d" | "7d">("30d");
  const s = window === "30d" ? d30 : d7;
  const beat = s.rows.filter((r) => r.beatsSol).length;
  return (
    <>
      <PageHeader
        eyebrow="Market"
        title={
          <>
            Memecoin Season Index: <span className="text-accent">{s.index}</span>, {s.label.toLowerCase()}.
          </>
        }
        aside={<Segmented options={["30d", "7d"] as const} value={window} onChange={setWindow} label="Window" />}
      >
        {beat} of the {s.rows.length} largest Solana memecoins beat SOL ({signedPct(s.solChange)}) over the last {window}.
      </PageHeader>

      <div className="grid gap-5 lg:grid-cols-3">
        <Card className="lg:col-span-2">
          <CardHeader eyebrow="Index" title={`${s.index} / 100`} />
          <div className="mt-5">
            <SeasonGauge index={s.index} />
          </div>
        </Card>
        <div className="grid gap-5">
          <Stat label={`SOL, ${window}`} value={signedPct(s.solChange)} />
          <Stat label="Memecoins beating SOL" value={`${beat} / ${s.rows.length}`} />
        </div>
      </div>

      <Card>
        <CardHeader eyebrow={`Performance, ${window}`} title="Top Solana memecoins by market cap, against SOL" />
        <div className="mt-4">
          <BarList
            diverging
            bars={s.rows.map((r) => ({
              key: r.id,
              label: (
                <span className="flex items-center gap-2">
                  {/* eslint-disable-next-line @next/next/no-img-element -- CoinGecko image host */}
                  <img src={r.image} alt="" className="size-5 rounded-full" />
                  <span className="font-medium">{r.symbol}</span>
                  <span className="text-ink-muted truncate">{r.name}</span>
                </span>
              ),
              value: r.change - s.solChange,
              display: signedPct(r.change),
              colour: r.beatsSol ? "alive" : "dead",
            }))}
          />
        </div>
        <p className="text-ink-muted mt-4 text-xs">
          Bars show each coin&apos;s return minus SOL&apos;s. Index = share of the top 50 coins in CoinGecko&apos;s Solana Meme
          category that beat SOL over the window. Season at 75 or more, SOL season at 25 or less.
        </p>
      </Card>
    </>
  );
}
