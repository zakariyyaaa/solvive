import { Suspense } from "react";
import { connection } from "next/server";
import type { Metadata } from "next";
import { Card, CardHeader } from "@/components/Card";
import { PageHeader, Pending, Stat, Unavailable } from "@/components/PageHeader";
import { ShareBar } from "@/components/charts/ShareBar";
import { getDexDominance } from "@/lib/metrics/dex";
import { usd } from "@/lib/format";

export const metadata: Metadata = { title: "DEX Dominance" };

const COLOURS = ["series-1", "series-2", "series-3", "series-4", "series-5", "series-6", "series-7"];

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
    ...shown.map((d, i) => ({ key: d.id, share: d.share, colour: COLOURS[i], label: d.name })),
    ...(rest > 0 ? [{ key: "other", share: rest, colour: "series-7", label: "Other" }] : []),
  ];

  return (
    <>
      <PageHeader
        eyebrow="Market"
        title={
          <>
            <span className="text-accent">{top.name}</span> handles {(top.share * 100).toFixed(0)}% of the volume in
            Solana&apos;s busiest pools.
          </>
        }
      >
        Share of 24-hour volume across the {poolCount} highest-volume Solana pools, {usd(total)} in all.
      </PageHeader>
      <div className="grid grid-cols-2 gap-5 lg:grid-cols-4">
        <Stat label="Top DEX" value={top.name} note={`${(top.share * 100).toFixed(1)}% of volume`} />
        <Stat label="Top 3 combined" value={`${(dexes.slice(0, 3).reduce((s, d) => s + d.share, 0) * 100).toFixed(0)}%`} />
        <Stat label="DEXes in the set" value={dexes.length} />
        <Stat label="24h volume, set" value={usd(total)} note={`${poolCount} pools`} />
      </div>
      <Card>
        <CardHeader eyebrow="Dominance" title="Share of 24h volume" />
        <div className="mt-4">
          <ShareBar parts={parts} />
        </div>
      </Card>
      <Card className="overflow-x-auto p-0">
        <table className="w-full min-w-xl text-sm">
          <thead>
            <tr className="text-ink-muted border-line border-b text-left text-xs uppercase">
              <th className="px-5 py-3 font-medium">DEX</th>
              <th className="px-3 py-3 text-right font-medium">24h volume</th>
              <th className="px-3 py-3 text-right font-medium">Share</th>
              <th className="px-5 py-3 text-right font-medium">Pools in set</th>
            </tr>
          </thead>
          <tbody>
            {dexes.map((d) => (
              <tr key={d.id} className="border-line border-b last:border-0">
                <td className="px-5 py-3 font-medium">{d.name}</td>
                <td className="px-3 py-3 text-right font-mono tabular-nums">{usd(d.volume)}</td>
                <td className="px-3 py-3 text-right font-mono tabular-nums">{(d.share * 100).toFixed(1)}%</td>
                <td className="text-ink-secondary px-5 py-3 text-right font-mono tabular-nums">{d.pools}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </Card>
      <p className="text-ink-muted text-xs">
        Source: CoinGecko onchain megafilter, Solana pools sorted by 24h volume, with each pool&apos;s DEX. The busiest pools
        carry most of the volume, but the long tail of small pools is not counted.
      </p>
    </>
  );
}

export default function DexPage() {
  return (
    <Suspense fallback={<Pending label="Adding up DEX volume…" />}>
      <Dex />
    </Suspense>
  );
}
