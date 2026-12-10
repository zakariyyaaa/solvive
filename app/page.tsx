import { Suspense, type ReactNode } from "react";
import { connection } from "next/server";
import Link from "next/link";
import { CardError, CardFallback, IndicatorCard } from "@/components/IndicatorCard";
import { PageHeader } from "@/components/PageHeader";
import { RainbowChart } from "@/components/charts/RainbowChart";
import { DecayCurve, DeltaList, Donut, SeasonDial, Waffle, ZeroColumns } from "@/components/charts/Mini";
import { SolPriceCard } from "@/components/SolPriceCard";
import { getSolPrice } from "@/lib/metrics/solPrice";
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
const venue = (market: string) => market.replace(/\s*\(?Futures\)?/i, "").split(/[\s.]/)[0];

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
      subtitle="Price against its long-run log-trend bands"
      title="SOL Rainbow"
      value={<span style={{ color: `var(--color-${BANDS[r.band].colour})` }}>{BANDS[r.band].label}</span>}
      insight={`${usd(r.price)} is ${r.z > 0 ? "+" : ""}${r.z.toFixed(2)}σ from SOL's log trend of ${usd(r.trend)}.`}
    >
      <RainbowChart rainbow={r} compact />
    </IndicatorCard>
  ));

const Price = () =>
  load("Solana", "/rainbow", getSolPrice, (p) => <SolPriceCard data={p} className="md:col-span-2 xl:row-span-2" />);

const Season = () =>
  load("Memecoin Season", "/memecoin-season", getMemecoinSeason, ({ d30 }) => (
    <IndicatorCard
      href="/memecoin-season"
      subtitle="Top 50 memecoins against SOL, 30d"
      title="Memecoin Season Index"
      value={`${d30.index} · ${d30.label}`}
      insight={`${d30.rows.filter((r) => r.beatsSol).length} of the top ${d30.rows.length} Solana memecoins beat SOL over 30 days.`}
    >
      <SeasonDial index={d30.index} />
    </IndicatorCard>
  ));

const Narratives = () =>
  load("Narrative Rotation", "/narratives", getNarratives, ({ narratives }) => {
    const w = narratives[0];
    return (
      <IndicatorCard
        href="/narratives"
        subtitle="Share of Solana market cap, week on week"
        title="Narrative Rotation"
        value={w.name}
        insight={`${w.name} gained the most share this week: ${(w.share * 100).toFixed(1)}% of tracked Solana market cap, ${((w.share - w.sharePrev) * 100).toFixed(1)}pt on the week.`}
      >
        <DeltaList
          rows={narratives.map((n, i) => ({ key: n.id, label: n.name, colour: COLOURS[i], share: n.share, delta: n.share - n.sharePrev }))}
        />
      </IndicatorCard>
    );
  });

const Dex = () =>
  load("DEX Dominance", "/dex-dominance", getDexDominance, ({ dexes, poolCount }) => (
    <IndicatorCard
      href="/dex-dominance"
      subtitle="24h volume in the busiest Solana pools"
      title="DEX Dominance"
      value={`${dexes[0].name} ${(dexes[0].share * 100).toFixed(0)}%`}
      insight={`Share of 24h volume in the ${poolCount} busiest Solana pools.`}
    >
      <Donut
        centre={`${poolCount}`}
        caption="pools"
        slices={[
          ...dexes.slice(0, 4).map((d, i) => ({ key: d.id, share: d.share, colour: COLOURS[i], label: d.name })),
          { key: "rest", share: dexes.slice(4).reduce((s, d) => s + d.share, 0), colour: "series-7", label: "Other" },
        ]}
      />
    </IndicatorCard>
  ));

const Derivatives = () =>
  load("Funding & OI", "/derivatives", getSolDerivatives, (d) => (
    <IndicatorCard
      href="/derivatives"
      subtitle="OI-weighted funding, rate by venue"
      title="SOL Funding & OI"
      value={`${d.weightedFunding >= 0 ? "+" : ""}${d.weightedFunding.toFixed(Math.abs(d.weightedFunding) < 0.001 ? 6 : 4)}%`}
      insight={`${Math.abs(d.weightedFunding) < 0.001 ? "Flat" : d.weightedFunding >= 0 ? "Longs pay shorts" : "Shorts pay longs"}, OI-weighted across ${d.perps.length} perps with ${usd(d.openInterest)} open.`}
    >
      <ZeroColumns
        bars={d.perps.map((p) => ({
          key: p.market + p.symbol,
          label: venue(p.market),
          value: p.fundingRate,
          display: `${p.fundingRate >= 0 ? "+" : ""}${p.fundingRate.toFixed(4)}%`,
        }))}
      />
    </IndicatorCard>
  ));

const Treasuries = () =>
  load("SOL Treasuries", "/treasuries", getSolTreasuries, (t) => (
    <IndicatorCard
      href="/treasuries"
      subtitle="Public companies holding SOL"
      title="SOL Treasuries"
      value={`${compact(t.totalHoldings)} SOL`}
      insight={`${t.companies.length} public companies, ${t.supplyShare.toFixed(2)}% of supply. ${t.companies[0].name} holds ${(t.companies[0].share * 100).toFixed(0)}%.`}
    >
      <Waffle
        slices={[
          ...t.companies.slice(0, 3).map((c, i) => ({ key: c.symbol + c.name, share: c.share, colour: COLOURS[i], label: c.name })),
          { key: "rest", share: t.companies.slice(3).reduce((s, c) => s + c.share, 0), colour: "series-7", label: `${t.companies.length - 3} others` },
        ]}
      />
    </IndicatorCard>
  ));

const Survival = () =>
  load("Launchpad Survival", "/survival", () => getSurvivalReport(dataSource()), (report) => {
    const days = [1, 2, 3, 5, 7];
    const rates = days.map((day) => {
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
        subtitle="Share of launches still alive, by day"
        title="Launchpad Survival"
        value={`${pct(rates[0])} alive at day 1`}
        insight={`Share of launches with $5k+ liquidity and $1k+ daily volume, across five launchpads. Day 7: ${pct(rates.at(-1)!)}.`}
      >
        <DecayCurve points={days.map((day, i) => ({ day, rate: rates[i] }))} />
      </IndicatorCard>
    );
  });

const SECTIONS = [
  {
    title: "SOL price & positioning",
    blurb: "Where SOL trades against its long-run trend, and how perp traders are leaning.",
    cards: [
      { title: "Solana", C: Price },
      { title: "SOL Rainbow", C: Rainbow },
      { title: "SOL Funding & OI", C: Derivatives },
    ],
  },
  {
    title: "Market rotation",
    blurb: "Where money moves inside Solana: memecoins against SOL, narratives, and the DEXes that carry the volume.",
    cards: [
      { title: "Memecoin Season Index", C: Season },
      { title: "Narrative Rotation", C: Narratives },
      { title: "DEX Dominance", C: Dex },
    ],
  },
  {
    title: "Holders & launches",
    blurb: "Who holds SOL for the long run, and how long new launchpad tokens last.",
    cards: [
      { title: "SOL Treasuries", C: Treasuries },
      { title: "Launchpad Survival", C: Survival },
    ],
  },
];

function WalletCard() {
  return (
    <Link
      href="/bag"
      className="bg-sol text-ink-inverse rounded-card flex min-h-64 flex-col justify-between gap-6 p-5 transition-opacity hover:opacity-95"
    >
      <p className="text-xs font-medium tracking-wide uppercase opacity-80">Wallet</p>
      <div>
        <p className="text-2xl font-semibold tracking-tight">Is your bag still alive?</p>
        <p className="mt-1 text-sm opacity-90">Connect a Solana wallet and see which launchpad tokens in it still trade.</p>
      </div>
    </Link>
  );
}

export default function Overview() {
  return (
    <>
      <PageHeader eyebrow="Overview" title={<>Solana&apos;s long tail, one card at a time.</>}>
        Valuation, rotation, positioning and survival for Solana, each with the sentence that explains it. Every number is
        live from CoinGecko.
      </PageHeader>
      <div className="flex flex-col gap-8">
        {SECTIONS.map((section, i) => (
          <section key={section.title} aria-labelledby={`section-${i}`}>
            <div className="mb-3 flex flex-wrap items-baseline gap-x-3 gap-y-1">
              <h2 id={`section-${i}`} className="text-lg font-semibold tracking-tight">
                {section.title}
              </h2>
              <p className="text-ink-muted text-sm">{section.blurb}</p>
            </div>
            <div className="grid gap-3 md:grid-cols-2 xl:grid-cols-3">
              {section.cards.map(({ title, C }) => (
                <Suspense key={title} fallback={<CardFallback title={title} />}>
                  <C />
                </Suspense>
              ))}
              {i === SECTIONS.length - 1 && <WalletCard />}
            </div>
          </section>
        ))}
      </div>
    </>
  );
}
