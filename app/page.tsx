import { cache, Suspense, type ReactNode } from "react";
import { connection } from "next/server";
import { Activity, Scale, Shuffle, Target } from "lucide-react";
import { FrameTab } from "@/components/FrameTab";
import { HexMap } from "@/components/charts/HexMap";
import { Stat } from "@/components/Stat";
import { Trend } from "@/components/Trend";
import {
  CardError,
  CardFallback,
  IndicatorCard,
} from "@/components/IndicatorCard";
import {
  AreaLine,
  DeltaList,
  Donut,
  MoverList,
  SeasonDial,
  SplitBars,
  ZeroColumns,
} from "@/components/charts/Mini";
import { OddsSection } from "@/components/OddsCards";
import { getOdds } from "@/lib/metrics/odds";
import { getMemecoinSeason } from "@/lib/metrics/memecoinSeason";
import { getNarratives } from "@/lib/metrics/narratives";
import { getDexDominance } from "@/lib/metrics/dex";
import {
  buyPressureByDex,
  getNewLaunches,
  getTrendingPools,
} from "@/lib/metrics/onchain";
import { getMajors, getSolanaBreadth, getSolBtc } from "@/lib/metrics/market";
import { signedPct, usd } from "@/lib/format";
import { Attribution } from "@/components/Attribution";

const COLOURS = [
  "series-1",
  "series-2",
  "series-3",
  "series-4",
  "series-5",
  "series-6",
];

async function load<T>(
  title: string,
  href: string,
  fetcher: () => Promise<T>,
  render: (data: T) => ReactNode,
) {
  await connection();
  let data: T;
  try {
    data = await fetcher();
  } catch (e) {
    console.error(`${title} failed:`, e instanceof Error ? e.message : e);
    return <CardError title={title} href={href} />;
  }
  return render(data);
}

const Season = () =>
  load("Memecoin Season", "/memecoin-season", getMemecoinSeason, ({ d30 }) => (
    <IndicatorCard
      href="/memecoin-season"
      subtitle="Top 50 vs SOL, 30D"
      title="Memecoin Season Index"
      value={`${d30.index}: ${d30.label}`}
      insight={`${d30.rows.filter((r) => r.beatsSol).length}/${d30.rows.length} beat SOL`}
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
        subtitle="Mcap share, 7D"
        title="Narrative Rotation"
        value={w.name}
        insight={`Top gainer: +${((w.share - w.sharePrev) * 100).toFixed(1)}pt`}
      >
        <DeltaList
          rows={narratives.map((n, i) => ({
            key: n.id,
            label: n.name,
            colour: COLOURS[i],
            share: n.share,
            delta: n.share - n.sharePrev,
          }))}
        />
      </IndicatorCard>
    );
  });

const Dex = () =>
  load(
    "DEX Dominance",
    "/dex-dominance",
    getDexDominance,
    ({ dexes, poolCount }) => (
      <IndicatorCard
        href="/dex-dominance"
        subtitle="Volume share, 24H"
        title="DEX Dominance"
        value={`${dexes[0].name} ${(dexes[0].share * 100).toFixed(0)}%`}
        insight={`Top ${poolCount} pools`}
      >
        <Donut
          centre={`${poolCount}`}
          caption="pools"
          slices={[
            ...dexes.slice(0, 4).map((d, i) => ({
              key: d.id,
              share: d.share,
              colour: COLOURS[i],
              label: d.name,
            })),
            {
              key: "rest",
              share: dexes.slice(4).reduce((s, d) => s + d.share, 0),
              colour: "series-7",
              label: "Other",
            },
          ]}
        />
      </IndicatorCard>
    ),
  );

const Trending = () =>
  load("Trending Pools", "/", getTrendingPools, (pools) => (
    <IndicatorCard
      shareAs="trending-pools"
      subtitle="Top 5, 24H"
      title="Trending Pools"
      value={usd(pools.slice(0, 5).reduce((s, p) => s + p.volume, 0))}
      insight="Volume, top 5"
    >
      <MoverList
        rows={pools.slice(0, 5).map((p) => ({
          key: p.id,
          label: p.name,
          sub: `${usd(p.volume)} vol on ${p.dex}`,
          image: p.image,
          change: p.change24h,
        }))}
      />
    </IndicatorCard>
  ));

const BuyPressure = () =>
  load("Buy Pressure", "/", getTrendingPools, (pools) => {
    const rows = buyPressureByDex(pools).slice(0, 5);
    const buys = rows.reduce((s, r) => s + r.buys, 0);
    const total = rows.reduce((s, r) => s + r.buys + r.sells, 0);
    const share = buys / (total || 1);
    return (
      <IndicatorCard
        shareAs="buy-pressure"
        subtitle="Trending pools, 24H"
        title="Buy Pressure"
        value={`${(share * 100).toFixed(0)}% buys`}
        insight={`${share >= 0.5 ? "Buyers lead" : "Sellers lead"}, ${(total / 1000).toFixed(1)}K trades`}
      >
        <SplitBars
          rows={rows.map((r) => ({
            key: r.dex,
            label: r.dex,
            buys: r.buys,
            sells: r.sells,
          }))}
        />
      </IndicatorCard>
    );
  });

const Launches = () =>
  load("New Launches", "/survival", getNewLaunches, (l) => (
    <IndicatorCard
      href="/survival"
      shareAs="new-launches"
      subtitle="New pools by venue"
      title="New Launches"
      value={`${l.perMinute.toFixed(1)} / min`}
      insight={`Last ${Math.round(l.minutes)} min`}
    >
      <Donut
        centre={`${l.sampled}`}
        caption="new pools"
        slices={[
          ...l.launchpads.slice(0, 4).map((d, i) => ({
            key: d.id,
            share: d.share,
            colour: COLOURS[i],
            label: d.name,
          })),
          {
            key: "rest",
            share: l.launchpads.slice(4).reduce((s, d) => s + d.share, 0),
            colour: "series-7",
            label: "Other",
          },
        ]}
      />
    </IndicatorCard>
  ));

const Majors = () =>
  load("SOL vs Majors", "/", getMajors, (majors) => {
    const sol = majors.find((m) => m.id === "solana")!;
    const rank = majors.indexOf(sol) + 1;
    return (
      <IndicatorCard
        shareAs="sol-vs-majors"
        subtitle="Return, 7D"
        title="SOL vs Majors"
        value={`SOL ${signedPct(sol.change7d)}`}
        insight={`#${rank} of ${majors.length}`}
      >
        <ZeroColumns
          showLabels
          caption="7d change"
          legend={["up", "down"]}
          bars={majors.map((m) => ({
            key: m.id,
            label: m.symbol,
            value: m.change7d,
            display: signedPct(m.change7d),
          }))}
        />
      </IndicatorCard>
    );
  });

const SolBtc = () =>
  load("SOL / BTC", "/rainbow", getSolBtc, (r) => (
    <IndicatorCard
      href="/rainbow"
      shareAs="sol-btc"
      subtitle="SOL in BTC, 30D"
      title="SOL / BTC"
      value={`${(r.last * 1000).toFixed(3)} mBTC`}
      insight={`${signedPct(r.change30d)} vs BTC`}
    >
      <div className="flex flex-col gap-4">
        <AreaLine
          values={r.values}
          labels={[
            `Low ${(r.low * 1000).toFixed(3)}`,
            `High ${(r.high * 1000).toFixed(3)}`,
          ]}
        />
        <div className="grid grid-cols-3 gap-2">
          <Stat label="24H" size="sm">
            <Trend up={r.change24h >= 0}>
              {Math.abs(r.change24h).toFixed(1)}%
            </Trend>
          </Stat>
          <Stat label="7D" size="sm">
            <Trend up={r.change7d >= 0}>
              {Math.abs(r.change7d).toFixed(1)}%
            </Trend>
          </Stat>
          <Stat label="From high" size="sm">
            {r.fromHigh > -0.05
              ? "At high"
              : `−${Math.abs(r.fromHigh).toFixed(1)}%`}
          </Stat>
        </div>
      </div>
    </IndicatorCard>
  ));

// Volume as a share of market cap; the cut-offs split the top 100 into visible tiers.
const HEAT = [0.01, 0.03, 0.1, 0.3];
const heatLevel = (t: number) => HEAT.filter((cut) => t >= cut).length;

const Breadth = () =>
  load("Trading Heat", "/", getSolanaBreadth, (b) => {
    const hottest = [...b.tokens].sort((x, y) => y.turnover - x.turnover)[0];
    const hot = b.tokens.filter((t) => t.turnover >= 0.1).length;
    return (
      <IndicatorCard
        shareAs="trading-heat"
        subtitle="Top 100, vol / mcap, 24H"
        title="Trading Heat"
        value={`${hot} hot`}
        insight={`Hottest: ${hottest.symbol} at ${(hottest.turnover * 100).toFixed(0)}%`}
      >
        <HexMap
          label="Top 100 Solana tokens by market cap, brighter means more volume for their size"
          scale={["<1%", "30%+"]}
          cells={b.tokens.map((t) => ({
            label: t.symbol,
            display: `${(t.turnover * 100).toFixed(1)}% of mcap`,
            level: heatLevel(t.turnover),
          }))}
        />
      </IndicatorCard>
    );
  });

const oddsOnce = cache(getOdds);

const TheOdds = () =>
  load("The odds", "/survival", oddsOnce, (odds) => (
    <OddsSection odds={odds} />
  ));

const SECTIONS = [
  {
    title: "The odds",
    icon: Target,
    cards: [{ title: "The odds", C: TheOdds }],
  },
  {
    title: "Solana rotation",
    icon: Shuffle,
    cards: [
      { title: "Memecoin Season Index", C: Season },
      { title: "Narrative Rotation", C: Narratives },
      { title: "DEX Dominance", C: Dex },
    ],
  },
  {
    title: "Solana on-chain",
    icon: Activity,
    cards: [
      { title: "Trending Pools", C: Trending },
      { title: "Buy Pressure", C: BuyPressure },
      { title: "New Launches", C: Launches },
    ],
  },
  {
    title: "SOL vs the market",
    icon: Scale,
    cards: [
      { title: "SOL vs Majors", C: Majors },
      { title: "SOL / BTC", C: SolBtc },
      { title: "Trading Heat", C: Breadth },
    ],
  },
];

export default function Overview() {
  return (
    <>
      <div className="flex flex-col gap-3">
        {SECTIONS.map((section, i) => (
          <section key={section.title} aria-labelledby={`section-${i}`}>
            <FrameTab aside={<Attribution />}>
              <h2
                id={`section-${i}`}
                className="flex items-center gap-2.5 text-lg font-semibold tracking-tight"
              >
                <section.icon size={18} className="text-accent" aria-hidden />
                {section.title}
              </h2>
            </FrameTab>
            <div className="grid grid-cols-1 tiles md:grid-cols-2 xl:grid-cols-3">
              {section.cards.map(({ title, C }) => (
                <Suspense key={title} fallback={<CardFallback title={title} />}>
                  <C />
                </Suspense>
              ))}
            </div>
          </section>
        ))}
      </div>
    </>
  );
}
