import "server-only";
import { OG, OgShareBar, type OgCard } from "./og";
import { getOdds } from "./metrics/odds";
import {
  buyPressureByDex,
  getNewLaunches,
  getTrendingPools,
} from "./metrics/onchain";
import { getMajors, getSolanaBreadth, getSolBtc } from "./metrics/market";
import { weeklyLeaders } from "./tracker";
import { shortDate, signedPct, signedUsd, usd } from "./format";

const whole = new Intl.NumberFormat("en-US", { maximumFractionDigits: 0 });
const twoSig = new Intl.NumberFormat("en-US", { maximumSignificantDigits: 2 });

type ShareCard = {
  title: string;
  // Where someone who opens the link lands.
  page: string;
  build: () => Promise<OgCard>;
};

// Prices start the scale at their low so the move shows; volumes start at zero.
function OgBars({ values, fromLow }: { values: number[]; fromLow?: boolean }) {
  const lo = fromLow ? Math.min(...values) * 0.995 : 0;
  const span = Math.max(...values) - lo || 1;
  return (
    <div
      style={{ display: "flex", alignItems: "flex-end", gap: 6, height: 120 }}
    >
      {values.map((v, i) => (
        <div
          key={i}
          style={{
            flex: 1,
            height: `${Math.max(((v - lo) / span) * 100, 3)}%`,
            background: i === values.length - 1 ? OG.accent : OG.lineStrong,
          }}
        />
      ))}
    </div>
  );
}

function OgSteps({ steps }: { steps: { label: string; count: number }[] }) {
  const top = Math.log10(steps[0].count + 1);
  return (
    <div style={{ display: "flex", gap: 18 }}>
      {steps.map((s, i) => (
        <div
          key={s.label}
          style={{ display: "flex", flex: 1, flexDirection: "column", gap: 10 }}
        >
          <div
            style={{
              display: "flex",
              fontSize: 34,
              fontWeight: 700,
              color: OG.ink,
            }}
          >
            {whole.format(s.count)}
          </div>
          <div
            style={{ display: "flex", height: 10, background: OG.lineStrong }}
          >
            <div
              style={{
                width: `${Math.max(Math.log10(s.count + 1) / top, 0.04) * 100}%`,
                background: i === steps.length - 1 ? OG.alive : OG.accent,
              }}
            />
          </div>
          <div style={{ display: "flex", fontSize: 20, color: OG.ink2 }}>
            {s.label}
          </div>
        </div>
      ))}
    </div>
  );
}

// Overview cards with no page of their own. Each gets a /s/<slug> link whose
// preview is that card's number, so a post on X shows what was shared.
export const SHARE_CARDS: Record<string, ShareCard> = {
  "launch-to-listing": {
    title: "Launch to listing",
    page: "/",
    build: async () => {
      const odds = await getOdds();
      return {
        eyebrow: "Launch to listing, pump.fun",
        value: twoSig.format(odds.oneIn),
        tone: "accent",
        insight: `launches per CoinGecko listing, ${odds.listingDays}D`,
      };
    },
  },
  "pumpswap-volume": {
    title: "PumpSwap volume",
    page: "/",
    build: async () => {
      const venue = (await getOdds()).pumpswap;
      if (!venue) throw new Error("no PumpSwap volume");
      return {
        eyebrow: "PumpSwap volume, 24H",
        value: usd(venue.volume24hUsd),
        tone: "accent",
        insight: "traded on graduated pump.fun tokens",
        visual: <OgBars values={venue.rolling.slice(-24).map((r) => r.usd)} />,
      };
    },
  },
  "the-journey": {
    title: "The journey",
    page: "/",
    build: async () => {
      const odds = await getOdds();
      return {
        eyebrow: `The journey, ${shortDate(odds.cohortStart).replace(/, \d{4}$/, "")} cohort`,
        value: `${whole.format(odds.alive)} still alive`,
        tone: "alive",
        visual: (
          <OgSteps
            steps={[
              { label: "Launched", count: odds.launched },
              { label: "Graduated", count: odds.graduated },
              { label: "Alive 4D+", count: odds.alive },
              { label: `Worth ${usd(odds.bigFdvUsd)}+`, count: odds.big },
            ]}
          />
        ),
      };
    },
  },
  "best-graduates": {
    title: "Best graduates",
    page: "/",
    build: async () => {
      const odds = await getOdds();
      const best = odds.survivors[0];
      if (!best) throw new Error("no survivors");
      return {
        eyebrow: `Best of ${shortDate(odds.cohortStart).replace(/, \d{4}$/, "")}'s graduates`,
        value: `${best.symbol} ${usd(best.fdvUsd)}`,
        tone: "accent",
        insight: `FDV, top of ${odds.survivors.length} survivors`,
      };
    },
  },
  "wallet-tracker": {
    title: "Wallet Tracker",
    page: "/",
    build: async () => {
      const [top] = await weeklyLeaders();
      if (!top) throw new Error("no wallets");
      return {
        eyebrow: "Wallet Tracker, realized PnL 7D",
        value: signedUsd(top.pnlUsd),
        tone: "alive",
        insight: `Top wallet ${top.address.slice(0, 4)}…${top.address.slice(-4)} on this week's launches`,
      };
    },
  },
  "trending-pools": {
    title: "Trending Pools",
    page: "/",
    build: async () => {
      const pools = (await getTrendingPools()).slice(0, 5);
      if (!pools.length) throw new Error("no pools");
      return {
        eyebrow: "Trending pools, 24H",
        value: usd(pools.reduce((s, p) => s + p.volume, 0)),
        tone: "accent",
        insight: `Top 5 volume, led by ${pools[0].name}`,
      };
    },
  },
  "buy-pressure": {
    title: "Buy Pressure",
    page: "/",
    build: async () => {
      const rows = buyPressureByDex(await getTrendingPools()).slice(0, 5);
      const buys = rows.reduce((s, r) => s + r.buys, 0);
      const total = rows.reduce((s, r) => s + r.buys + r.sells, 0);
      if (!total) throw new Error("no trades");
      const share = buys / total;
      return {
        eyebrow: "Buy pressure, trending pools 24H",
        value: `${(share * 100).toFixed(0)}% buys`,
        tone: share >= 0.5 ? "alive" : "dead",
        insight: `${share >= 0.5 ? "Buyers lead" : "Sellers lead"} over ${(total / 1000).toFixed(1)}K trades`,
        visual: (
          <OgShareBar
            slices={[
              { label: "Buys", share },
              { label: "Sells", share: 1 - share },
            ]}
          />
        ),
      };
    },
  },
  "new-launches": {
    title: "New Launches",
    page: "/survival",
    build: async () => {
      const l = await getNewLaunches();
      return {
        eyebrow: "New Solana pools",
        value: `${l.perMinute.toFixed(1)} / min`,
        tone: "accent",
        insight: `${l.sampled} new pools in the last ${Math.round(l.minutes)} min`,
        visual: (
          <OgShareBar
            slices={l.launchpads
              .slice(0, 4)
              .map((d) => ({ label: d.name, share: d.share }))}
          />
        ),
      };
    },
  },
  "sol-vs-majors": {
    title: "SOL vs Majors",
    page: "/",
    build: async () => {
      const majors = await getMajors();
      const sol = majors.find((m) => m.id === "solana");
      if (!sol) throw new Error("no SOL");
      return {
        eyebrow: "SOL vs majors, 7D",
        value: `SOL ${signedPct(sol.change7d)}`,
        tone: sol.change7d >= 0 ? "alive" : "dead",
        insight: `#${majors.indexOf(sol) + 1} of ${majors.length} majors this week`,
      };
    },
  },
  "sol-btc": {
    title: "SOL / BTC",
    page: "/",
    build: async () => {
      const r = await getSolBtc();
      return {
        eyebrow: "SOL in BTC, 30D",
        value: `${(r.last * 1000).toFixed(3)} mBTC`,
        tone: r.change30d >= 0 ? "alive" : "dead",
        insight: `${signedPct(r.change30d)} vs BTC over 30 days`,
        visual: <OgBars values={r.values.slice(-30)} fromLow />,
      };
    },
  },
  "trading-heat": {
    title: "Trading Heat",
    page: "/",
    build: async () => {
      const b = await getSolanaBreadth();
      const hottest = [...b.tokens].sort((x, y) => y.turnover - x.turnover)[0];
      const hot = b.tokens.filter((t) => t.turnover >= 0.1).length;
      return {
        eyebrow: "Trading heat, top 100 Solana",
        value: `${hot} hot tokens`,
        tone: "accent",
        insight: `Hottest: ${hottest.symbol} traded ${(hottest.turnover * 100).toFixed(0)}% of its mcap`,
      };
    },
  },
};
