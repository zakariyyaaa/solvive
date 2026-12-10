import { Suspense } from "react";
import { connection } from "next/server";
import type { Metadata } from "next";
import { Card, CardHeader } from "@/components/Card";
import { PageHeader, Pending, Unavailable } from "@/components/PageHeader";
import { BarList } from "@/components/charts/BarList";
import { ShareBar } from "@/components/charts/ShareBar";
import { getNarratives } from "@/lib/metrics/narratives";
import { signedPct, usd } from "@/lib/format";

export const metadata: Metadata = { title: "Narrative Rotation" };

const COLOURS = ["series-1", "series-2", "series-3", "series-4", "series-5", "series-6"];

async function Narratives() {
  await connection();
  let data;
  try {
    data = await getNarratives();
  } catch (e) {
    return <Unavailable error={e} />;
  }
  const { narratives, total } = data;
  const colourOf = new Map(narratives.map((n, i) => [n.id, COLOURS[i % COLOURS.length]]));
  const winner = narratives[0];
  const loser = narratives.at(-1)!;
  const pt = (n: { share: number; sharePrev: number }) => (n.share - n.sharePrev) * 100;

  return (
    <>
      <PageHeader
        eyebrow="Market"
        title={
          <>
            <span className="text-accent">{winner.name}</span> took the most share of Solana&apos;s narratives this week.
          </>
        }
      >
        {winner.name} moved {pt(winner) >= 0 ? "+" : ""}
        {pt(winner).toFixed(1)} points to {(winner.share * 100).toFixed(1)}% of {usd(total)} tracked; {loser.name} gave up the
        most ({pt(loser).toFixed(1)} points).
      </PageHeader>

      <Card>
        <CardHeader eyebrow="Share of tracked market cap" title="This week against last week" />
        <div className="mt-4 flex flex-col gap-5">
          <div>
            <p className="text-ink-muted mb-2 text-xs">Now</p>
            <ShareBar parts={narratives.map((n) => ({ key: n.id, share: n.share, colour: colourOf.get(n.id)!, label: n.name }))} />
          </div>
          <div>
            <p className="text-ink-muted mb-2 text-xs">7 days ago</p>
            <ShareBar parts={narratives.map((n) => ({ key: n.id, share: n.sharePrev, colour: colourOf.get(n.id)!, label: n.name }))} />
          </div>
        </div>
      </Card>

      <div className="grid gap-5 lg:grid-cols-2">
        <Card>
          <CardHeader eyebrow="Rotation" title="Change in share, percentage points" />
          <div className="mt-4">
            <BarList
              diverging
              bars={narratives.map((n) => ({
                key: n.id,
                label: n.name,
                value: pt(n),
                display: `${pt(n) >= 0 ? "+" : ""}${pt(n).toFixed(1)}pt`,
                colour: pt(n) >= 0 ? "alive" : "dead",
              }))}
            />
          </div>
        </Card>
        <Card>
          <CardHeader eyebrow="Leaders" title="Best 7-day performers in each narrative" />
          <ul className="mt-4 flex flex-col gap-3 text-sm">
            {narratives.map((n) => (
              <li key={n.id} className="flex flex-wrap items-center gap-2">
                <span className="w-24 shrink-0 font-medium">{n.name}</span>
                <span className="text-ink-muted w-24 shrink-0 text-xs">{signedPct(n.change7d)} · {n.coins} coins</span>
                {n.leaders.map((l) => (
                  <span key={l.symbol} className="bg-surface-sunken flex items-center gap-1.5 rounded-full px-2.5 py-1 text-xs">
                    {/* eslint-disable-next-line @next/next/no-img-element -- CoinGecko image host */}
                    <img src={l.image} alt="" className="size-4 rounded-full" />
                    {l.symbol}
                    <span className={l.change7d >= 0 ? "text-alive" : "text-dead"}>{signedPct(l.change7d, 0)}</span>
                  </span>
                ))}
              </li>
            ))}
          </ul>
        </Card>
      </div>

      <Card>
        <CardHeader eyebrow="Method" title="What counts as a Solana narrative" />
        <p className="text-ink-secondary mt-2 text-sm">
          The top 250 coins of each CoinGecko category (<code>/coins/markets?category=…</code>), kept only if CoinGecko also lists
          them in its Solana Ecosystem category; Solana Meme is used as is. Last week&apos;s market cap is today&apos;s divided by
          each coin&apos;s 7-day price change, so supply changes are ignored. SOL itself and stablecoins are left out.
        </p>
      </Card>
    </>
  );
}

export default function NarrativesPage() {
  return (
    <Suspense fallback={<Pending label="Weighing Solana narratives…" />}>
      <Narratives />
    </Suspense>
  );
}
