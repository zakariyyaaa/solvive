import "server-only";
import { cacheLife } from "next/cache";
import { onchain } from "../coingecko";
import { num } from "../survival";

type Info = {
  data: {
    attributes: {
      websites: string[];
      twitter_handle: string | null;
      telegram_handle: string | null;
      discord_url: string | null;
      gt_score: number | null;
      gt_score_details: Record<string, number> | null;
      gt_verified: boolean;
      mint_authority: string | null;
      freeze_authority: string | null;
      is_honeypot: string | boolean | null;
      developer_holding_percentage: string | number | null;
      holders: {
        distribution_percentage: Record<string, string> | null;
      } | null;
    };
  };
};

type TopHolders = {
  data: {
    attributes: {
      holders: {
        rank: number;
        address: string;
        label: string | null;
        percentage: string;
        value: string | null;
      }[];
    };
  };
};

type HoldersChart = {
  data: { attributes: { token_holders_list: [string, number][] } };
};

type RawPool = {
  id: string;
  attributes: {
    name: string;
    pool_created_at: string | null;
    reserve_in_usd: string | null;
    volume_usd: Record<string, string | null>;
    price_change_percentage: Record<string, string | null>;
    transactions: Record<
      string,
      { buys: number; sells: number; buyers: number; sellers: number }
    >;
  };
  relationships: { dex: { data: { id: string } } };
};

export type TokenPool = {
  id: string;
  name: string;
  dex: string;
  liquidity: number;
  volume: number;
  change24h: number;
};

export type Flow = {
  window: string;
  buys: number;
  sells: number;
  buyers: number;
  sellers: number;
  volume: number | null;
};

export type Holder = {
  rank: number;
  address: string;
  label: string | null;
  pct: number;
  pool: boolean;
  twin: boolean;
};

export type TokenOnchain = {
  pools: TokenPool[];
  liquidity: number;
  firstPoolAt: string | null;
  deepestPool: string | null;
  // Price change of the deepest pool, per window.
  moves: { label: string; value: number }[];
  flows: Flow[];
  holders: number | null;
  holdersWeekAgo: number | null;
  holdersSeries: number[];
  top: Holder[];
  top10Pct: number | null;
  poolPct: number;
  devPct: number | null;
  twins: { count: number; pct: number };
  score: number | null;
  scoreParts: { label: string; value: number }[];
  verified: boolean;
  mintRevoked: boolean | null;
  freezeRevoked: boolean | null;
  honeypot: boolean | null;
  links: { href: string; label: string }[];
};

const WINDOWS = [
  ["m5", "5m"],
  ["h1", "1h"],
  ["h6", "6h"],
  ["h24", "24h"],
] as const;

// A pump.fun sniper splits one buy across many fresh wallets, which leaves a run of
// top holders with near-identical bags. Organic holders almost never line up so evenly.
const TWIN_TOLERANCE = 0.03;
const TWIN_MIN = 4;
const TWIN_MIN_PCT = 0.1;

function twinsOf(people: { pct: number }[]) {
  const sorted = people
    .map((p, i) => ({ pct: p.pct, i }))
    .filter((p) => p.pct >= TWIN_MIN_PCT)
    .sort((a, b) => b.pct - a.pct);
  let best: number[] = [];
  let lo = 0;
  for (let hi = 0; hi < sorted.length; hi++) {
    while (sorted[lo].pct > sorted[hi].pct * (1 + TWIN_TOLERANCE)) lo++;
    if (hi - lo + 1 > best.length)
      best = sorted.slice(lo, hi + 1).map((p) => p.i);
  }
  return best.length >= TWIN_MIN ? new Set(best) : new Set<number>();
}

const safe = <T>(p: Promise<T>) => p.catch(() => null);

const truthy = (v: string | boolean | null | undefined) =>
  v == null || v === "unknown" ? null : v === true || v === "yes";

export async function getTokenOnchain(address: string): Promise<TokenOnchain> {
  "use cache: remote";
  cacheLife("minutes");
  const base = `/networks/solana/tokens/${address}`;
  const [poolsRes, info, topRes, chart] = await Promise.all([
    onchain<{
      data: RawPool[];
      included?: { id: string; type: string; attributes: { name: string } }[];
    }>(`${base}/pools`, { include: "dex" }),
    safe(onchain<Info>(`${base}/info`)),
    safe(onchain<TopHolders>(`${base}/top_holders`, { holders: 20 })),
    safe(onchain<HoldersChart>(`${base}/holders_chart`, { days: 7 })),
  ]);

  const dexNames = new Map(
    (poolsRes.included ?? [])
      .filter((i) => i.type === "dex")
      .map((i) => [i.id, i.attributes.name]),
  );
  const raw = [...poolsRes.data].sort(
    (a, b) =>
      num(b.attributes.reserve_in_usd) - num(a.attributes.reserve_in_usd),
  );
  const pools = raw
    .map((p) => {
      const dex = p.relationships.dex.data.id;
      return {
        id: p.id,
        name: p.attributes.name,
        dex: dexNames.get(dex) ?? dex,
        liquidity: num(p.attributes.reserve_in_usd),
        volume: num(p.attributes.volume_usd.h24),
        change24h: num(p.attributes.price_change_percentage.h24),
      };
    })
    .sort((a, b) => b.volume - a.volume)
    .slice(0, 8);
  const deepest = raw[0];
  const created = raw
    .map((p) => p.attributes.pool_created_at)
    .filter((d): d is string => Boolean(d))
    .sort();

  const flows: Flow[] = WINDOWS.map(([key, label]) => {
    const sum = (f: "buys" | "sells" | "buyers" | "sellers") =>
      raw.reduce((s, p) => s + (p.attributes.transactions?.[key]?.[f] ?? 0), 0);
    const vol = raw.reduce(
      (s, p) => s + num(p.attributes.volume_usd?.[key] ?? null),
      0,
    );
    return {
      window: label,
      buys: sum("buys"),
      sells: sum("sells"),
      buyers: sum("buyers"),
      sellers: sum("sellers"),
      volume: vol || null,
    };
  });

  // The pool's vault holds the token side of the pool, about half its USD reserve.
  const deepestReserve = deepest ? num(deepest.attributes.reserve_in_usd) : 0;
  const rawTop = topRes?.data.attributes.holders ?? [];
  const isPool = (value: string | null) =>
    deepestReserve > 0 && num(value) >= deepestReserve * 0.3;
  const people = rawTop
    .filter((h) => !isPool(h.value))
    .map((h) => ({ pct: num(h.percentage) }));
  const twinIdx = twinsOf(people);
  let personIdx = 0;
  const top: Holder[] = rawTop.map((h) => {
    const pool = isPool(h.value);
    const twin = !pool && twinIdx.has(personIdx);
    if (!pool) personIdx++;
    return {
      rank: h.rank,
      address: h.address,
      label: h.label,
      pct: num(h.percentage),
      pool,
      twin,
    };
  });
  const nonPool = top.filter((h) => !h.pool);
  const twins = top.filter((h) => h.twin);

  const series = chart?.data.attributes.token_holders_list ?? [];
  const a = info?.data.attributes;
  const links = [
    ...(a?.websites ?? [])
      .slice(0, 1)
      .map((href) => ({ href, label: "Website" })),
    ...(a?.twitter_handle && !a.twitter_handle.includes("/")
      ? [
          {
            href: `https://x.com/${a.twitter_handle}`,
            label: `@${a.twitter_handle}`,
          },
        ]
      : []),
    ...(a?.telegram_handle
      ? [{ href: `https://t.me/${a.telegram_handle}`, label: "Telegram" }]
      : []),
    ...(a?.discord_url ? [{ href: a.discord_url, label: "Discord" }] : []),
    { href: `https://solscan.io/token/${address}`, label: "Solscan" },
  ];

  return {
    pools,
    liquidity: raw.reduce((s, p) => s + num(p.attributes.reserve_in_usd), 0),
    firstPoolAt: created[0] ?? null,
    deepestPool: deepest ? deepest.id.replace(/^solana_/, "") : null,
    moves: deepest
      ? WINDOWS.map(([key, label]) => ({
          label,
          value: num(deepest.attributes.price_change_percentage[key] ?? null),
        }))
      : [],
    flows,
    holders: series.length ? series[series.length - 1][1] : null,
    holdersWeekAgo: series.length > 1 ? series[0][1] : null,
    holdersSeries: series.map((s) => s[1]),
    top,
    top10Pct: nonPool.length
      ? nonPool.slice(0, 10).reduce((s, h) => s + h.pct, 0)
      : null,
    poolPct: top.filter((h) => h.pool).reduce((s, h) => s + h.pct, 0),
    devPct:
      a?.developer_holding_percentage == null
        ? null
        : num(String(a.developer_holding_percentage)),
    twins: { count: twins.length, pct: twins.reduce((s, h) => s + h.pct, 0) },
    score: a?.gt_score ?? null,
    scoreParts: Object.entries(a?.gt_score_details ?? {}).map(([k, v]) => ({
      label: k[0].toUpperCase() + k.slice(1),
      value: v,
    })),
    verified: Boolean(a?.gt_verified),
    mintRevoked: a?.mint_authority == null ? null : a.mint_authority === "no",
    freezeRevoked:
      a?.freeze_authority == null ? null : a.freeze_authority === "no",
    honeypot: truthy(a?.is_honeypot),
    links,
  };
}

const CANDLES = [
  { label: "1m", path: "minute", aggregate: 1, limit: 240 },
  { label: "15m", path: "minute", aggregate: 15, limit: 96 },
  { label: "1h", path: "hour", aggregate: 1, limit: 168 },
  { label: "1D", path: "day", aggregate: 1, limit: 90 },
];

// Closing prices of the deepest pool per candle size, oldest first, in ms.
export async function getPoolCandles(
  pool: string,
): Promise<{ label: string; points: [number, number][] }[]> {
  "use cache: remote";
  cacheLife("minutes");
  const lists = await Promise.all(
    CANDLES.map((c) =>
      safe(
        onchain<{ data: { attributes: { ohlcv_list: number[][] } } }>(
          `/networks/solana/pools/${pool}/ohlcv/${c.path}`,
          {
            aggregate: c.aggregate,
            limit: c.limit,
            currency: "usd",
            token: "base",
          },
        ),
      ),
    ),
  );
  return CANDLES.map((c, i) => ({
    label: c.label,
    points: (lists[i]?.data.attributes.ohlcv_list ?? [])
      .map(([t, , , , close]) => [t * 1000, close] as [number, number])
      .reverse(),
  })).filter((c) => c.points.length > 1);
}
