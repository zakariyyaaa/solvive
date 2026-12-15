import { Suspense } from "react";
import { connection } from "next/server";
import type { Metadata } from "next";
import { Card, CardHeader } from "@/components/Card";
import {
  PageHeader,
  Pending,
  Stat,
  Unavailable,
} from "@/components/PageHeader";
import { ShareBar } from "@/components/charts/ShareBar";
import { getDexDominance } from "@/lib/metrics/dex";
import { compact, usd } from "@/lib/format";
import { Logo } from "@/components/Logo";
import { CoinGeckoLink } from "@/components/Attribution";
import { Reveal } from "@/components/Reveal";

export const metadata: Metadata = { title: "DEX Dominance" };

const COLOURS = [
  "series-1",
  "series-2",
  "series-3",
  "series-4",
  "series-5",
  "series-6",
  "series-7",
];

async function Dex() {
  await connection();
  let data;
  try {
    data = await getDexDominance();
  } catch (e) {
    return <Unavailable error={e} />;
  }
  const { dexes, poolCount, total } = data;
  const top = dexes[0];
  const shown = dexes.slice(0, 6);
  const rest = dexes.slice(6).reduce((s, d) => s + d.share, 0);
  const parts = [
    ...shown.map((d, i) => ({
      key: d.id,
      share: d.share,
      colour: COLOURS[i],
      label: d.name,
    })),
    ...(rest > 0
      ? [{ key: "other", share: rest, colour: "series-7", label: "Other" }]
      : []),
  ];

  return (
    <>
      <PageHeader
        eyebrow="Market"
        title={
          <>
            <span className="text-accent">{top.name}</span> has{" "}
            {(top.share * 100).toFixed(0)}% of volume.
          </>
        }
      >
        {usd(total)} of 24h volume across the top {poolCount} pools.
      </PageHeader>
      <div className="grid grid-cols-2 tiles lg:grid-cols-4">
        <Stat
          label="Top DEX"
          value={top.name}
          note={`${(top.share * 100).toFixed(1)}% of volume`}
        />
        <Stat
          label="Top 3 combined"
          value={`${(dexes.slice(0, 3).reduce((s, d) => s + d.share, 0) * 100).toFixed(0)}%`}
        />
        <Stat label="DEXes in the set" value={dexes.length} />
        <Stat
          label="24h volume, set"
          value={usd(total)}
          note={`${poolCount} pools`}
        />
      </div>
      <Card>
        <CardHeader eyebrow="Dominance" title="Share of 24h volume" />
        <div className="mt-4">
          <ShareBar parts={parts} />
        </div>
      </Card>
      <Card className="overflow-x-auto p-0">
        <table className="w-full text-sm sm:min-w-xl">
          <thead>
            <tr className="text-ink-muted border-line border-b text-left text-xs uppercase">
              <th className="px-3 py-3 font-medium sm:px-5">DEX</th>
              <th className="px-3 py-3 text-right font-medium">24h volume</th>
              <th className="px-3 py-3 text-right font-medium">Share</th>
              <th className="hidden px-3 py-3 text-right font-medium sm:table-cell">
                Liquidity
              </th>
              <th className="hidden px-3 py-3 text-right font-medium sm:table-cell">
                Trades 24h
              </th>
              <th className="hidden px-5 py-3 text-right font-medium sm:table-cell">
                Pools in set
              </th>
            </tr>
          </thead>
          <tbody>
            {dexes.map((d) => (
              <tr key={d.id} className="border-line border-b last:border-0">
                <td className="px-3 py-3 font-medium sm:px-5">
                  <span className="flex items-center gap-2.5">
                    <Logo src={d.image} label={d.name} className="size-6" />
                    {d.name}
                  </span>
                </td>
                <td className="px-3 py-3 text-right font-mono tabular-nums">
                  {usd(d.volume)}
                </td>
                <td className="px-3 py-3 text-right font-mono tabular-nums">
                  {(d.share * 100).toFixed(1)}%
                </td>
                <td className="hidden px-3 py-3 text-right font-mono tabular-nums sm:table-cell">
                  {d.liquidity ? usd(d.liquidity) : "–"}
                </td>
                <td className="text-ink-secondary hidden px-3 py-3 text-right font-mono tabular-nums sm:table-cell">
                  {d.trades ? compact(d.trades) : "–"}
                </td>
                <td className="text-ink-secondary hidden px-5 py-3 text-right font-mono tabular-nums sm:table-cell">
                  {d.pools}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </Card>
      <p className="text-ink-muted text-xs">
        Source: <CoinGeckoLink /> onchain megafilter, top Solana pools by 24h
        volume.
      </p>
    </>
  );
}

export default function DexPage() {
  return (
    <Suspense fallback={<Pending label="Adding up DEX volume…" />}>
      <Reveal>
        <Dex />
      </Reveal>
    </Suspense>
  );
}
