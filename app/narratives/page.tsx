import { Suspense } from "react";
import Link from "next/link";
import { connection } from "next/server";
import type { Metadata } from "next";
import { Card, CardHeader } from "@/components/Card";
import { PageHeader, Pending, Unavailable } from "@/components/PageHeader";
import { BarPanel } from "@/components/BarPanel";
import { ShareBars } from "@/components/charts/ShareBar";
import { getNarratives } from "@/lib/metrics/narratives";
import { getNarrativePerformance } from "@/lib/metrics/narrativePerformance";
import { NarrativePerformance } from "@/components/NarrativePerformance";
import { signedPct } from "@/lib/format";
import { Logo } from "@/components/Logo";
import { Trend } from "@/components/Trend";
import { Reveal } from "@/components/Reveal";

export const metadata: Metadata = { title: "Narrative Rotation" };

const COLOURS = [
  "series-1",
  "series-2",
  "series-3",
  "series-4",
  "series-5",
  "series-6",
];

async function Performance() {
  let data;
  try {
    data = await getNarrativePerformance();
  } catch {
    return null;
  }
  return <NarrativePerformance data={data} />;
}

async function Narratives() {
  await connection();
  let data;
  try {
    data = await getNarratives();
  } catch (e) {
    return <Unavailable error={e} />;
  }
  const { narratives } = data;
  const colourOf = new Map(
    narratives.map((n, i) => [n.id, COLOURS[i % COLOURS.length]]),
  );
  const winner = narratives[0];
  const loser = narratives.at(-1)!;
  const pt = (n: { share: number; sharePrev: number }) =>
    (n.share - n.sharePrev) * 100;

  return (
    <>
      <PageHeader
        eyebrow="Market"
        title={
          <>
            <span className="text-accent">{winner.name}</span> led this week.
          </>
        }
      >
        {winner.name} {pt(winner) >= 0 ? "+" : ""}
        {pt(winner).toFixed(1)}pt to {(winner.share * 100).toFixed(1)}%.{" "}
        {loser.name} {pt(loser).toFixed(1)}pt.
      </PageHeader>

      <Card>
        <CardHeader
          eyebrow="Share of tracked market cap"
          title="This week vs last"
        />
        <div className="mt-4">
          <ShareBars
            rows={[
              { label: "Now", key: "share" as const },
              { label: "7 days ago", key: "sharePrev" as const },
            ].map((r) => ({
              label: r.label,
              parts: narratives.map((n) => ({
                key: n.id,
                share: n[r.key],
                colour: colourOf.get(n.id)!,
                label: n.name,
              })),
            }))}
          />
        </div>
      </Card>

      <Suspense fallback={<Pending label="Ranking coins per narrative…" />}>
        <Reveal>
          <Performance />
        </Reveal>
      </Suspense>

      <div className="grid grid-cols-1 tiles lg:grid-cols-2">
        <BarPanel
          eyebrow="Rotation"
          title="Share change, pt"
          labelHeader="Narrative"
          valueHeader="Change"
          extraHeaders={["Share"]}
          diverging
          rows={narratives.map((n) => ({
            key: n.id,
            label: n.name,
            value: pt(n),
            display: signedPct(pt(n)).replace("%", "pt"),
            colour: pt(n) >= 0 ? "alive" : "dead",
            cells: [`${(n.share * 100).toFixed(1)}%`],
          }))}
        />
        <Card>
          <CardHeader eyebrow="Leaders" title="Top 3 per narrative, 7D" />
          <div className="mt-4 overflow-x-auto">
            <table className="w-full text-sm sm:min-w-xl lg:min-w-0">
              <thead>
                <tr className="text-ink-muted border-line border-b text-left text-xs tracking-wider uppercase">
                  <th className="py-2 pr-3 font-medium">Narrative</th>
                  <th className="px-3 py-2 text-right font-medium">7D</th>
                  {[1, 2, 3].map((r) => (
                    <th
                      key={r}
                      className={`px-3 py-2 font-medium ${r > 1 ? "hidden sm:table-cell" : ""} ${r > 2 ? "lg:hidden xl:table-cell" : ""}`}
                    >
                      #{r}
                    </th>
                  ))}
                </tr>
              </thead>
              <tbody>
                {narratives.map((n) => (
                  <tr key={n.id} className="border-line border-b last:border-0">
                    <td className="py-3 pr-3">
                      <span className="block font-medium">{n.name}</span>
                      <span className="text-ink-muted font-mono text-xs">
                        {n.coins} coins
                      </span>
                    </td>
                    <td className="px-3 py-3 text-right font-mono">
                      <Trend up={n.change7d >= 0}>
                        {Math.abs(n.change7d).toFixed(1)}%
                      </Trend>
                    </td>
                    {[0, 1, 2].map((k) => {
                      const l = n.leaders[k];
                      return (
                        <td
                          key={k}
                          className={`px-3 py-3 ${k > 0 ? "hidden sm:table-cell" : ""} ${k > 1 ? "lg:hidden xl:table-cell" : ""}`}
                        >
                          {l && (
                            <Link
                              href={`/token/${l.id}`}
                              className="group/leader flex items-center gap-2 font-mono text-xs"
                            >
                              <Logo
                                src={l.image}
                                label={l.symbol}
                                className="size-5"
                              />
                              <span className="text-ink group-hover/leader:text-accent truncate transition-colors">
                                {l.symbol}
                              </span>
                              <span
                                className={`ml-auto ${l.change7d >= 0 ? "text-alive" : "text-dead"}`}
                              >
                                {signedPct(l.change7d, 0)}
                              </span>
                            </Link>
                          )}
                        </td>
                      );
                    })}
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </Card>
      </div>

      <Card>
        <CardHeader eyebrow="Method" title="What counts" />
        <p className="text-ink-secondary mt-2 text-sm">
          Top 250 coins per CoinGecko category that are also in Solana
          Ecosystem. Last week&apos;s cap is today&apos;s over the 7d change.
          SOL and stablecoins are excluded.
        </p>
      </Card>
    </>
  );
}

export default function NarrativesPage() {
  return (
    <Suspense fallback={<Pending label="Weighing Solana narratives…" />}>
      <Reveal>
        <Narratives />
      </Reveal>
    </Suspense>
  );
}
