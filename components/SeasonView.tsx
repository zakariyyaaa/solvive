"use client";

import { useState } from "react";
import type { MemecoinSeason } from "@/lib/metrics/memecoinSeason";
import { signedPct } from "@/lib/format";
import { Card, CardHeader, Segmented } from "./Card";
import { BarPanel } from "./BarPanel";
import { LogoMap } from "./charts/LogoMap";
import { PageHeader, Stat } from "./PageHeader";

export function SeasonGauge({ index }: { index: number }) {
  return (
    <div>
      <div className="blocks bg-line-strong relative h-4">
        <span
          className="absolute inset-y-0 left-0"
          style={{
            width: `${index}%`,
            background: `var(--color-${index >= 75 ? "alive" : index <= 25 ? "violet" : "accent"})`,
          }}
        />
        {[25, 75].map((v) => (
          <span
            key={v}
            className="bg-ink-secondary absolute -inset-y-1 w-px"
            style={{ left: `${v}%` }}
          />
        ))}
      </div>
      <div className="text-ink-muted relative mt-2 h-4 font-mono text-xs">
        <span className="text-violet absolute left-0">
          SOL<span className="hidden sm:inline"> season</span>
        </span>
        <span className="absolute -translate-x-1/2" style={{ left: "25%" }}>
          25
        </span>
        <span className="absolute -translate-x-1/2" style={{ left: "75%" }}>
          75
        </span>
        <span className="text-accent absolute right-0">
          Memecoin<span className="hidden sm:inline"> season</span>
        </span>
      </div>
    </div>
  );
}

export function SeasonView({
  d30,
  d7,
}: {
  d30: MemecoinSeason;
  d7: MemecoinSeason;
}) {
  const [window, setWindow] = useState<"30d" | "7d">("30d");
  const s = window === "30d" ? d30 : d7;
  const beat = s.rows.filter((r) => r.beatsSol).length;
  return (
    <>
      <PageHeader
        eyebrow="Market"
        title={
          <>
            Index <span className="text-accent">{s.index}</span>:{" "}
            {s.label.toLowerCase()}
          </>
        }
        aside={
          <Segmented
            options={["30d", "7d"] as const}
            value={window}
            onChange={setWindow}
            label="Window"
          />
        }
      >
        {beat}/{s.rows.length} beat SOL ({signedPct(s.solChange)}) over {window}
        .
      </PageHeader>

      <div className="grid grid-cols-1 tiles lg:grid-cols-3">
        <Card className="lg:col-span-2">
          <CardHeader eyebrow="Index" title={`${s.index} / 100`} />
          <div className="mt-5">
            <SeasonGauge index={s.index} />
          </div>
        </Card>
        <div className="grid grid-cols-1 tiles">
          <Stat label={`SOL, ${window}`} value={signedPct(s.solChange)} />
          <Stat
            label="Memecoins beating SOL"
            value={`${beat} / ${s.rows.length}`}
          />
        </div>
      </div>

      <BarPanel
        eyebrow={`Performance, ${window}`}
        title="Top memes vs SOL"
        labelHeader="Coin"
        valueHeader="Return"
        extraHeaders={["vs SOL"]}
        diverging
        chart={
          <LogoMap
            points={s.rows.map((r) => ({
              key: r.id,
              href: `/token/${r.id}`,
              image: r.image,
              symbol: r.symbol,
              change: r.change,
            }))}
            baseline={s.solChange}
            baselineLabel={`SOL ${signedPct(s.solChange)}`}
          />
        }
        rows={s.rows.map((r) => ({
          key: r.id,
          label: (
            <span className="flex items-center gap-2">
              {/* eslint-disable-next-line @next/next/no-img-element -- CoinGecko image host */}
              <img src={r.image} alt="" className="size-5" />
              <span className="font-medium">{r.symbol}</span>
              <span className="text-ink-muted truncate">{r.name}</span>
            </span>
          ),
          value: r.change - s.solChange,
          display: signedPct(r.change),
          colour: r.beatsSol ? "alive" : "dead",
          cells: [signedPct(r.change - s.solChange)],
        }))}
      >
        <p className="text-ink-muted mt-4 text-xs">
          Each logo sits at its return; right of the dashed line beat SOL.
          Season at 75+, SOL season at 25 or less.
        </p>
      </BarPanel>
    </>
  );
}
