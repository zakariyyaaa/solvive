import "server-only";
import { cacheLife } from "next/cache";
import {
  coingecko,
  onchain,
  tokenAddress,
  tokensByAddress,
  type Pool,
} from "../coingecko";
import { ALIVE_RULE } from "../launchpads";
import { inParallel } from "../report";
import { isAlive, num } from "../survival";
import { command, snapshot } from "../snapshot";
import { redisConfig } from "../levels";

const HOUR = 3_600_000;
const DAY = 24 * HOUR;
// GeckoTerminal drops launch pools that never traded after five to seven days, so the
// cohort is the last whole UTC day that ended at least four days ago. Fixing it to the
// calendar keeps the count steady until midnight instead of moving every hour.
const COHORT_AGE_HOURS = 96;
// A day of pump.fun launches is ~1,500 pages, and launches swing threefold from one
// hour to the next, so one full minute is counted in every hour and scaled to the day.
const LAUNCH_SAMPLES = 24;
const LAUNCH_SAMPLE_MS = 60_000;
// PumpSwap gets ~170 pages of pools a day, most of them not graduations, so half an
// hour is counted in every two.
const GRAD_SAMPLES = 12;
const GRAD_SAMPLE_MS = HOUR / 2;
const BIG_FDV_USD = 100_000;
const LISTING_DAYS = 14;
const JOURNEY_DAYS = [1, 7, 14];
// Launch pools that never traded are gone after about seven days, so an older day can
// only be counted from history saved while it was still whole.
const RECOVERABLE_MS = 7 * DAY;
const HISTORY_TTL_S = 60 * 24 * 3600;
// A cold cohort day is ~120 calls (then kept for the day). The megafilter throttles
// bursts well below the plan's 500 a minute, so two streams at a time.
const STREAMS = 2;

export type Survivor = {
  symbol: string;
  name: string;
  image: string | null;
  liquidityUsd: number;
  fdvUsd: number;
  volume24hUsd: number;
  change24h: number;
  pool: string;
  // Hourly closes over the last day; only the first few survivors carry one.
  spark: number[];
};
export type Listing = {
  id: string;
  name: string;
  symbol: string;
  image: string;
  listedAt: number;
};

export type Venue = {
  volume24hUsd: number;
  // CoinGecko's exchange volume chart is a rolling 24h total sampled every
  // 10 minutes, priced here at the BTC price of the same moment.
  rolling: { t: number; usd: number }[];
};

export type JourneyWindow = {
  days: number;
  from: number;
  launched: number;
  graduated: number;
  alive: number;
  big: number;
  listed: number;
  listedDays: number;
  // Days whose launch and graduation counts are the average of the saved days.
  estimatedDays: number;
  aliveFaces: Face[];
  bigFaces: Face[];
  listingFaces: Face[];
};

export type Odds = {
  journey?: JourneyWindow[];
  cohortStart: number;
  launched: number;
  graduated: number;
  alive: number;
  big: number;
  listingsPerDay: number;
  listingDays: number;
  listingCount: number;
  oneIn: number;
  survivors: Survivor[];
  // A few logos per funnel step, for tokens that have one.
  launchFaces: Face[];
  graduateFaces: Face[];
  pumpLogo: string | null;
  pumpswap: Venue | null;
  listings: Listing[];
  afterListing: AfterListing;
  rule: typeof ALIVE_RULE;
  bigFdvUsd: number;
};

async function allPages(params: Record<string, string | number>) {
  const pools: Pool[] = [];
  for (let page = 1; page <= 200; page++) {
    const res = await onchain<{ data: Pool[] }>("/pools/megafilter", {
      networks: "solana",
      ...params,
      page,
    });
    pools.push(...res.data);
    if (res.data.length < 20) break;
  }
  return pools;
}

function cohortDayStart(now: number) {
  return Math.floor((now - COHORT_AGE_HOURS * HOUR) / DAY) * DAY - DAY;
}

// The megafilter filters by age in hours, counted back from the moment of the call.
function createdBetween(from: number, to: number) {
  const now = Date.now();
  return {
    pool_created_hour_min: (now - to) / HOUR,
    pool_created_hour_max: (now - from) / HOUR,
  };
}

async function launchesPerDay(dayStart: number) {
  const samples = Array.from(
    { length: LAUNCH_SAMPLES },
    (_, i) => dayStart + i * HOUR + HOUR / 2,
  );
  const counts = await inParallel(samples, STREAMS, async (from) => {
    const pools = await allPages({
      dexes: "pump-fun",
      sort: "pool_created_at_desc",
      ...createdBetween(from, from + LAUNCH_SAMPLE_MS),
    });
    return pools;
  });
  const sampled = LAUNCH_SAMPLES * LAUNCH_SAMPLE_MS;
  const perWindow = counts.map((pools) => new Set(pools.map((p) => p.id)).size);
  return {
    perDay: (perWindow.reduce((a, b) => a + b, 0) / sampled) * DAY,
    sample: mintsOf(counts.flat()),
  };
}

// Most fresh launches have no logo yet, so take enough mints to find a few that do.
const FACE_POOL = 30;

function mintsOf(pools: Pool[]) {
  return [
    ...new Set(
      pools.map((p) => tokenAddress(p.relationships.base_token.data.id)),
    ),
  ].slice(0, FACE_POOL);
}

// A pump.fun token graduates by migrating to a PumpSwap pool, and its mint keeps the
// "pump" suffix, which separates migrations from pools people open by hand.
function pumpMints(pools: Pool[]) {
  const byToken = new Map<string, Pool>();
  for (const pool of pools) {
    const address = tokenAddress(pool.relationships.base_token.data.id);
    if (!address.endsWith("pump")) continue;
    const seen = byToken.get(address);
    if (
      !seen ||
      num(pool.attributes.reserve_in_usd) > num(seen.attributes.reserve_in_usd)
    )
      byToken.set(address, pool);
  }
  return [...byToken.values()];
}

async function graduatesPerDay(dayStart: number) {
  const step = DAY / GRAD_SAMPLES;
  const samples = Array.from(
    { length: GRAD_SAMPLES },
    (_, i) => dayStart + i * step + (step - GRAD_SAMPLE_MS) / 2,
  );
  const slices = await inParallel(samples, STREAMS, (from) =>
    allPages({
      dexes: "pumpswap",
      sort: "pool_created_at_desc",
      ...createdBetween(from, from + GRAD_SAMPLE_MS),
    }),
  );
  const sampled = GRAD_SAMPLES * GRAD_SAMPLE_MS;
  const graduates = pumpMints(slices.flat());
  return {
    perDay: (graduates.length / sampled) * DAY,
    sample: mintsOf(graduates),
  };
}

// The cohort day is fixed until midnight UTC, so its counts are kept for the day.
async function cohortCounts(dayStart: number) {
  "use cache: remote";
  cacheLife("days");
  const [launches, graduates] = await Promise.all([
    launchesPerDay(dayStart),
    graduatesPerDay(dayStart),
  ]);
  return {
    launched: launches.perDay,
    graduated: graduates.perDay,
    launchSample: launches.sample,
    graduateSample: graduates.sample,
  };
}

// Survivors are few, so the megafilter does the alive test and returns only them.
async function aliveGraduates(from: number, to: number) {
  const pools = await allPages({
    dexes: "pumpswap",
    ...createdBetween(from, to),
    reserve_in_usd_min: ALIVE_RULE.minLiquidityUsd,
    h24_volume_usd_min: ALIVE_RULE.minVolume24hUsd,
  });
  return pumpMints(pools).filter((p) =>
    isAlive({
      liquidityUsd: num(p.attributes.reserve_in_usd),
      volume24hUsd: num(p.attributes.volume_usd.h24),
    }),
  );
}

type NewCoin = { id: string; activated_at: number };
type ListedCoin = { id: string; platforms?: Record<string, string> };
type Market = {
  id: string;
  name: string;
  symbol: string;
  image: string;
  market_cap: number | null;
  ath_change_percentage: number | null;
  total_volume: number | null;
  price_change_percentage_24h: number | null;
};

export type AfterListing = {
  medianMcapUsd: number | null;
  medianFromAthPct: number | null;
  medianVolumeUsd: number | null;
  up24h: number;
  sampled: number;
};

function median(xs: number[]) {
  if (!xs.length) return null;
  const s = [...xs].sort((a, b) => a - b);
  const mid = s.length >> 1;
  return s.length % 2 ? s[mid] : (s[mid - 1] + s[mid]) / 2;
}

// Median, not mean: one breakout would otherwise speak for the whole window.
function afterListing(markets: Market[]): AfterListing {
  const caps = markets.flatMap((m) => (m.market_cap ? [m.market_cap] : []));
  const fromAth = markets.flatMap((m) =>
    m.ath_change_percentage == null ? [] : [m.ath_change_percentage],
  );
  return {
    medianMcapUsd: median(caps),
    medianFromAthPct: median(fromAth),
    medianVolumeUsd: median(
      markets.flatMap((m) => (m.total_volume ? [m.total_volume] : [])),
    ),
    up24h: markets.filter((m) => (m.price_change_percentage_24h ?? 0) > 0)
      .length,
    sampled: markets.length,
  };
}

async function pumpListings(now: number) {
  const [fresh, all] = await Promise.all([
    coingecko<NewCoin[]>("/coins/list/new"),
    coingecko<ListedCoin[]>("/coins/list", { include_platform: "true" }),
  ]);
  const mint = new Map(all.map((c) => [c.id, c.platforms?.solana ?? ""]));
  // /coins/list/new holds the latest 200 listings, which can span fewer days than asked.
  const oldest = Math.min(...fresh.map((c) => c.activated_at * 1000));
  const days = Math.min(LISTING_DAYS, (now - oldest) / (24 * HOUR));
  const pump = fresh
    .filter(
      (c) =>
        mint.get(c.id)?.endsWith("pump") &&
        now - c.activated_at * 1000 <= days * 24 * HOUR,
    )
    .sort((a, b) => b.activated_at - a.activated_at);

  // One /coins/markets call takes up to 250 ids, more than a window ever holds.
  const recent = pump.slice(0, 250);
  const markets = recent.length
    ? await coingecko<Market[]>("/coins/markets", {
        vs_currency: "usd",
        ids: recent.map((c) => c.id).join(","),
      })
    : [];
  const byId = new Map(markets.map((m) => [m.id, m]));
  const listings = recent.flatMap((c) => {
    const m = byId.get(c.id);
    return m
      ? [
          {
            id: c.id,
            name: m.name,
            symbol: m.symbol.toUpperCase(),
            image: m.image,
            listedAt: c.activated_at * 1000,
          },
        ]
      : [];
  });
  return {
    perDay: pump.length / days,
    days: Math.round(days),
    count: pump.length,
    listings,
    after: afterListing(markets),
  };
}

// Every survivor, best first: there are rarely more than a few dozen.
const SPARKS = 5;

type Ohlcv = { data: { attributes: { ohlcv_list: number[][] } } };

async function hourlyCloses(pool: string) {
  try {
    const res = await onchain<Ohlcv>(
      `/networks/solana/pools/${pool}/ohlcv/hour`,
      { limit: 24 },
    );
    return res.data.attributes.ohlcv_list.map((c) => c[4]).reverse();
  } catch {
    return [];
  }
}

async function survivorsOf(alive: Pool[]): Promise<Survivor[]> {
  const top = [...alive]
    .sort((a, b) => num(b.attributes.fdv_usd) - num(a.attributes.fdv_usd))
    .slice(0, 30);
  if (!top.length) return [];
  const [{ tokens }, sparks] = await Promise.all([
    tokensByAddress(
      top.map((p) => tokenAddress(p.relationships.base_token.data.id)),
    ),
    inParallel(top.slice(0, SPARKS), STREAMS, (p) =>
      hourlyCloses(p.attributes.address),
    ),
  ]);
  const byAddress = new Map(
    tokens.map((t) => [t.attributes.address, t.attributes]),
  );
  return top.map((p, i) => {
    const t = byAddress.get(tokenAddress(p.relationships.base_token.data.id));
    return {
      symbol: t?.symbol ?? p.attributes.name.split(" / ")[0],
      name: t?.name ?? p.attributes.name.split(" / ")[0],
      image: t?.image_url && t.image_url !== "missing.png" ? t.image_url : null,
      liquidityUsd: num(p.attributes.reserve_in_usd),
      fdvUsd: num(p.attributes.fdv_usd),
      volume24hUsd: num(p.attributes.volume_usd.h24),
      change24h: num(p.attributes.price_change_percentage?.h24),
      pool: p.attributes.address,
      spark: sparks[i] ?? [],
    };
  });
}

async function pumpLogo() {
  const [coin] = await coingecko<{ image: string }[]>("/coins/markets", {
    vs_currency: "usd",
    ids: "pump-fun",
  });
  return coin?.image ?? null;
}

// CoinGecko reports exchange volume in BTC. Only today's figure is priced in USD;
// the 30 days stay in BTC so the trend isn't bent by BTC's own moves.
async function pumpswapVolume(): Promise<Venue | null> {
  try {
    const [exchange, chart, btc, btcHistory] = await Promise.all([
      coingecko<{ trade_volume_24h_btc: number }>("/exchanges/pumpswap"),
      coingecko<[number, string][]>("/exchanges/pumpswap/volume_chart", {
        days: 1,
      }),
      coingecko<{ bitcoin: { usd: number } }>("/simple/price", {
        ids: "bitcoin",
        vs_currencies: "usd",
      }),
      coingecko<{ prices: [number, number][] }>("/coins/bitcoin/market_chart", {
        vs_currency: "usd",
        days: 1,
      }),
    ]);
    const priceAt = (ms: number) =>
      btcHistory.prices.reduce((best, p) =>
        Math.abs(p[0] - ms) < Math.abs(best[0] - ms) ? p : best,
      )[1];
    return {
      volume24hUsd: exchange.trade_volume_24h_btc * btc.bitcoin.usd,
      rolling: chart.map(([t, v]) => ({ t, usd: Number(v) * priceAt(t) })),
    };
  } catch (error) {
    console.error("PumpSwap volume failed:", error);
    return null;
  }
}

// href is missing on faces saved before logos linked to token pages.
export type Face = { image: string; symbol: string; href?: string };

const FACES = 12;

async function facesOf(mints: string[]): Promise<Face[]> {
  if (!mints.length) return [];
  try {
    const { tokens } = await tokensByAddress(mints);
    return tokens
      .flatMap((t) =>
        t.attributes.image_url && t.attributes.image_url !== "missing.png"
          ? [
              {
                image: t.attributes.image_url,
                symbol: t.attributes.symbol,
                href: `/token/${t.attributes.address}`,
              },
            ]
          : [],
      )
      .slice(0, FACES);
  } catch {
    return [];
  }
}

export const getOdds = () => snapshot("odds", HOUR, buildOdds);

async function buildOdds(): Promise<Odds> {
  const now = Date.now();
  const dayStart = cohortDayStart(now);
  const widest = Math.max(...JOURNEY_DAYS);
  const [listed, cohort, aliveWide] = await Promise.all([
    pumpListings(now),
    cohortCounts(dayStart),
    aliveGraduates(dayStart - (widest - 1) * DAY, dayStart + DAY),
  ]);
  const alive = aliveWide.filter((p) => createdAt(p) >= dayStart);
  const big = alive.filter((p) => num(p.attributes.fdv_usd) >= BIG_FDV_USD);
  const { launched, graduated } = cohort;
  const [survivors, logo, pumpswap, launchFaces, graduateFaces, journey] =
    await Promise.all([
      survivorsOf(alive),
      pumpLogo(),
      pumpswapVolume(),
      facesOf(cohort.launchSample),
      facesOf(cohort.graduateSample),
      buildJourney(now, dayStart, cohort, aliveWide, listed).catch((e) => {
        console.error("journey failed:", e instanceof Error ? e.message : e);
        return undefined;
      }),
    ]);

  return {
    journey,
    cohortStart: dayStart,
    launched: Math.round(launched),
    graduated: Math.round(graduated),
    alive: alive.length,
    big: big.length,
    listingsPerDay: listed.perDay,
    listingDays: listed.days,
    listingCount: listed.count,
    oneIn: listed.perDay > 0 ? launched / listed.perDay : 0,
    survivors,
    launchFaces,
    graduateFaces,
    pumpLogo: logo,
    pumpswap,
    listings: listed.listings,
    afterListing: listed.after,
    rule: ALIVE_RULE,
    bigFdvUsd: BIG_FDV_USD,
  };
}

const createdAt = (p: Pool) => Date.parse(p.attributes.pool_created_at);

type DayCounts = { launched: number; graduated: number };
const historyKey = (day: number) => `solvive:cohort:${day}`;

async function readHistory(days: number[]) {
  const saved = new Map<number, DayCounts>();
  const redis = redisConfig();
  if (!redis) return saved;
  const raw = await command<(string | null)[]>(
    redis,
    "MGET",
    ...days.map(historyKey),
  ).catch(() => []);
  days.forEach((d, i) => {
    if (raw[i]) saved.set(d, JSON.parse(raw[i]!) as DayCounts);
  });
  return saved;
}

async function saveHistory(entries: [number, DayCounts][]) {
  const redis = redisConfig();
  if (!redis) return;
  await Promise.all(
    entries.map(([d, c]) =>
      command(
        redis,
        "SET",
        historyKey(d),
        JSON.stringify(c),
        "EX",
        HISTORY_TTL_S,
      ),
    ),
  ).catch(() => null);
}

// Every cohort day is saved while it can still be counted whole, so the wider
// windows fill in with real days; until then a missing day takes the average.
async function dailyCounts(
  now: number,
  dayStart: number,
  cohort: DayCounts,
  days: number,
) {
  const all = Array.from({ length: days }, (_, i) => dayStart - i * DAY);
  const saved = await readHistory(all);
  const fresh: [number, DayCounts][] = [
    [dayStart, { launched: cohort.launched, graduated: cohort.graduated }],
  ];
  const recoverable = all.filter(
    (d) => d !== dayStart && !saved.has(d) && d >= now - RECOVERABLE_MS,
  );
  const counted = await Promise.all(
    recoverable.map((d) => cohortCounts(d).catch(() => null)),
  );
  recoverable.forEach((d, i) => {
    const c = counted[i];
    if (c) fresh.push([d, { launched: c.launched, graduated: c.graduated }]);
  });
  for (const [d, c] of fresh) saved.set(d, c);
  await saveHistory(fresh);
  return { all, saved };
}

async function buildJourney(
  now: number,
  dayStart: number,
  cohort: DayCounts,
  aliveWide: Pool[],
  listed: { listings: Listing[]; days: number },
): Promise<JourneyWindow[]> {
  const { all, saved } = await dailyCounts(
    now,
    dayStart,
    cohort,
    Math.max(...JOURNEY_DAYS),
  );
  const known = [...saved.values()];
  const mean = (k: keyof DayCounts) =>
    known.reduce((s, c) => s + c[k], 0) / known.length;
  const byFdv = (pools: Pool[]) =>
    [...pools]
      .sort((a, b) => num(b.attributes.fdv_usd) - num(a.attributes.fdv_usd))
      .map((p) => tokenAddress(p.relationships.base_token.data.id))
      .slice(0, FACE_POOL);

  return Promise.all(
    JOURNEY_DAYS.map(async (days) => {
      const window = all.slice(0, days);
      const missing = window.filter((d) => !saved.has(d)).length;
      const sum = (k: keyof DayCounts) =>
        window.reduce((s, d) => s + (saved.get(d)?.[k] ?? 0), 0) +
        missing * mean(k);
      const from = dayStart - (days - 1) * DAY;
      const alive = aliveWide.filter((p) => createdAt(p) >= from);
      const big = alive.filter((p) => num(p.attributes.fdv_usd) >= BIG_FDV_USD);
      const recent = listed.listings.filter(
        (l) => now - l.listedAt <= days * DAY,
      );
      const [aliveFaces, bigFaces] = await Promise.all([
        facesOf(
          byFdv(alive.filter((p) => num(p.attributes.fdv_usd) < BIG_FDV_USD)),
        ),
        facesOf(byFdv(big)),
      ]);
      return {
        days,
        from,
        launched: Math.round(sum("launched")),
        graduated: Math.round(sum("graduated")),
        alive: alive.length,
        big: big.length,
        listed: recent.length,
        listedDays: Math.min(days, listed.days),
        estimatedDays: missing,
        aliveFaces,
        bigFaces,
        listingFaces: recent.slice(0, FACES).map((l) => ({
          image: l.image,
          symbol: l.symbol,
          href: `/token/${l.id}`,
        })),
      };
    }),
  );
}
