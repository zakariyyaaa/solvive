import { Suspense, type ReactNode } from "react";
import { connection } from "next/server";
import Link from "next/link";
import { CardError, CardFallback, IndicatorCard } from "@/components/IndicatorCard";
import { PageHeader } from "@/components/PageHeader";
import { RainbowChart } from "@/components/charts/RainbowChart";
import { ShareBar } from "@/components/charts/ShareBar";
import { Sparkline } from "@/components/charts/Sparkline";
import { SeasonGauge } from "@/components/SeasonView";
import { BANDS, getSolRainbow } from "@/lib/metrics/rainbow";
import { getMemecoinSeason } from "@/lib/metrics/memecoinSeason";
import { getNarratives } from "@/lib/metrics/narratives";
import { getDexDominance } from "@/lib/metrics/dex";
import { getSolDerivatives } from "@/lib/metrics/derivatives";
import { getSolTreasuries } from "@/lib/metrics/treasuries";
import { getSurvivalReport } from "@/lib/report";
import { dataSource } from "@/lib/coingecko";
import { compact, pct, usd } from "@/lib/format";

const COLOURS = ["series-1", "series-2", "series-3", "series-4", "series-5", "series-6"];

async function load<T>(title: string, href: string, fetcher: () => Promise<T>, render: (data: T) => ReactNode) {
  await connection();
  let data: T;
  try {
    data = await fetcher();
  } catch {
    return <CardError title={title} href={href} />;
  }
  return render(data);
}

const Rainbow = () =>
  load("SOL Rainbow", "/rainbow", getSolRainbow, (r) => (
    <IndicatorCard
      href="/rainbow"
      group="Valuation"
      title="SOL Rainbow"
      value={<span style={{ color: `var(--color-${BANDS[r.band].colour})` }}>{BANDS[r.band].label}</span>}
      insight={`${usd(r.price)} is ${r.z > 0 ? "+" : ""}${r.z.toFixed(2)}σ from SOL's log trend of ${usd(r.trend)}.`}
    >
      <RainbowChart rainbow={r} compact />
    </IndicatorCard>
  ));

const Season = () =>
  load("Memecoin Season", "/memecoin-season", getMemecoinSeason, ({ d30 }) => (
    <IndicatorCard
      href="/memecoin-season"
      group="Market"
      title="Memecoin Season Index"
      value={`${d30.index} · ${d30.label}`}
      insight={`${d30.rows.filter((r) => r.beatsSol).length} of the top ${d30.rows.length} Solana memecoins beat SOL over 30 days.`}
    >
      <div className="pt-3">
        <SeasonGauge index={d30.index} />
      </div>
    </IndicatorCard>
  ));

const Narratives = () =>
  load("Narrative Rotation", "/narratives", getNarratives, ({ narratives }) => {
    const w = narratives[0];
    return (
      <IndicatorCard
        href="/narratives"
        group="Market"
        title="Narrative Rotation"
        value={w.name}
        insight={`Gained the most share this week: ${(w.share * 100).toFixed(1)}% of tracked Solana market cap, ${((w.share - w.sharePrev) * 100).toFixed(1)}pt on the week.`}
      >
        <ShareBar parts={narratives.map((n, i) => ({ key: n.id, share: n.share, colour: COLOURS[i], label: n.name }))} />
      </IndicatorCard>
    );
  });

const Dex = () =>
  load("DEX Dominance", "/dex-dominance", getDexDominance, ({ dexes, poolCount }) => (
    <IndicatorCard
      href="/dex-dominance"
      group="Market"
      title="DEX Dominance"
      value={`${dexes[0].name} ${(dexes[0].share * 100).toFixed(0)}%`}
      insight={`Share of 24h volume in the ${poolCount} busiest Solana pools.`}
    >
      <ShareBar parts={dexes.slice(0, 4).map((d, i) => ({ key: d.id, share: d.share, colour: COLOURS[i], label: d.name }))} />
    </IndicatorCard>
  ));

const Derivatives = () =>
  load("Funding & OI", "/derivatives", getSolDerivatives, (d) => (
    <IndicatorCard
      href="/derivatives"
      group="Positioning"
      title="SOL Funding & OI"
      value={`${d.weightedFunding >= 0 ? "+" : ""}${d.weightedFunding.toFixed(4)}%`}
      insight={`${Math.abs(d.weightedFunding) < 0.001 ? "Flat" : d.weightedFunding >= 0 ? "Longs pay shorts" : "Shorts pay longs"}, OI-weighted across ${d.perps.length} perps with ${usd(d.openInterest)} open.`}
    >
      <ShareBar
        parts={[
          ...d.perps.slice(0, 3).map((p, i) => ({ key: p.market + p.symbol, share: p.share, colour: COLOURS[i], label: p.market.replace(" (Futures)", "") })),
          { key: "rest", share: d.perps.slice(3).reduce((s, p) => s + p.share, 0), colour: "series-7", label: "Other" },
        ]}
      />
    </IndicatorCard>
  ));

const Treasuries = () =>
  load("SOL Treasuries", "/treasuries", getSolTreasuries, (t) => (
    <IndicatorCard
      href="/treasuries"
      group="Holders"
      title="SOL Treasuries"
      value={`${compact(t.totalHoldings)} SOL`}
      insight={`${t.companies.length} public companies, ${t.supplyShare.toFixed(2)}% of supply. ${t.companies[0].name} holds ${(t.companies[0].share * 100).toFixed(0)}%.`}
    >
      <ShareBar
        parts={[
          ...t.companies.slice(0, 3).map((c, i) => ({ key: c.symbol + c.name, share: c.share, colour: COLOURS[i], label: c.symbol })),
          { key: "rest", share: t.companies.slice(3).reduce((s, c) => s + c.share, 0), colour: "series-7", label: "Other" },
        ]}
      />
    </IndicatorCard>
  ));

const Survival = () =>
  load("Launchpad Survival", "/survival", () => getSurvivalReport(dataSource()), (report) => {
    const rates = [1, 2, 3, 5, 7].map((day) => {
      let sampled = 0;
      let alive = 0;
      for (const l of report.launchpads) {
        const c = l.cohorts.find((c) => c.days === day);
        sampled += c?.sampled ?? 0;
        alive += c?.alive ?? 0;
      }
      return sampled ? alive / sampled : 0;
    });
    return (
      <IndicatorCard
        href="/survival"
        group="Launchpads"
        title="Launchpad Survival"
        value={`${pct(rates[0])} alive at day 1`}
        insight={`Share of launches with $5k+ liquidity and $1k+ daily volume, across five launchpads. Day 7: ${pct(rates.at(-1)!)}.`}
      >
        <Sparkline values={rates} colour="accent" />
      </IndicatorCard>
    );
  });

const CARDS = [
  { title: "SOL Rainbow", C: Rainbow },
  { title: "Memecoin Season Index", C: Season },
  { title: "Narrative Rotation", C: Narratives },
  { title: "DEX Dominance", C: Dex },
  { title: "SOL Funding & OI", C: Derivatives },
  { title: "SOL Treasuries", C: Treasuries },
  { title: "Launchpad Survival", C: Survival },
];

export default function Overview() {
  return (
    <>
      <PageHeader eyebrow="Overview" title={<>Solana&apos;s long tail, one card at a time.</>}>
        Valuation, rotation, positioning and survival for Solana, each with the sentence that explains it. Every number is
        live from CoinGecko.
      </PageHeader>
      <div className="grid gap-5 md:grid-cols-2 xl:grid-cols-3">
        {CARDS.map(({ title, C }) => (
          <Suspense key={title} fallback={<CardFallback title={title} />}>
            <C />
          </Suspense>
        ))}
        <Link
          href="/bag"
          className="bg-sol text-ink-inverse rounded-card flex flex-col justify-between gap-6 p-5 transition-opacity hover:opacity-95"
        >
          <p className="text-xs font-medium tracking-wide uppercase opacity-80">Wallet</p>
          <div>
            <p className="text-2xl font-semibold tracking-tight">Is your bag still alive?</p>
            <p className="mt-1 text-sm opacity-90">Connect a Solana wallet and see which launchpad tokens in it still trade.</p>
          </div>
        </Link>
      </div>
    </>
  );
}
