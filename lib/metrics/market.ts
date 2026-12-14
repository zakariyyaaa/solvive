import "server-only";
import { cacheLife } from "next/cache";
import { coingecko } from "../coingecko";

const MAJORS = [
  "bitcoin",
  "ethereum",
  "solana",
  "binancecoin",
  "ripple",
  "dogecoin",
  "cardano",
  "tron",
];

export type Major = { id: string; symbol: string; change7d: number };

export async function getMajors(): Promise<Major[]> {
  "use cache: remote";
  cacheLife("minutes");
  const rows = await coingecko<
    {
      id: string;
      symbol: string;
      price_change_percentage_7d_in_currency: number | null;
    }[]
  >("/coins/markets", {
    vs_currency: "usd",
    ids: MAJORS.join(","),
    price_change_percentage: "7d",
  });
  return rows
    .map((r) => ({
      id: r.id,
      symbol: r.symbol.toUpperCase(),
      change7d: r.price_change_percentage_7d_in_currency ?? 0,
    }))
    .sort((a, b) => b.change7d - a.change7d);
}

const DAY_MS = 86_400_000;

export type SolBtc = {
  values: number[];
  last: number;
  change30d: number;
  change24h: number;
  change7d: number;
  // Percent below the 30-day high; 0 at the high.
  fromHigh: number;
  high: number;
  low: number;
};

export async function getSolBtc(): Promise<SolBtc> {
  "use cache: remote";
  cacheLife("minutes");
  const { prices } = await coingecko<{ prices: [number, number][] }>(
    "/coins/solana/market_chart",
    {
      vs_currency: "btc",
      days: 30,
    },
  );
  const values = prices.map(([, v]) => v);
  const last = values.at(-1)!;
  const lastAt = prices.at(-1)![0];
  const changeSince = (ms: number) => {
    const then = prices.find(([t]) => t >= lastAt - ms)?.[1] ?? values[0];
    return ((last - then) / then) * 100;
  };
  const high = Math.max(...values);
  return {
    values,
    last,
    change30d: ((last - values[0]) / values[0]) * 100,
    change24h: changeSince(DAY_MS),
    change7d: changeSince(7 * DAY_MS),
    fromHigh: ((last - high) / high) * 100,
    high,
    low: Math.min(...values),
  };
}

// Moves under half a percent count as flat, so stablecoins in the category don't read as breadth.
const FLAT = 0.5;

export type Breadth = {
  up: number;
  flat: number;
  down: number;
  total: number;
  best: { symbol: string; change: number };
  worst: { symbol: string; change: number };
  // Market-cap order, largest first.
  // 24h volume over market cap: how hard each token traded for its size.
  tokens: { symbol: string; name: string; change: number; turnover: number }[];
};

export async function getSolanaBreadth(): Promise<Breadth> {
  "use cache: remote";
  cacheLife("minutes");
  const rows = await coingecko<
    {
      symbol: string;
      name: string;
      price_change_percentage_24h: number | null;
      total_volume: number | null;
      market_cap: number | null;
    }[]
  >("/coins/markets", {
    vs_currency: "usd",
    category: "solana-ecosystem",
    order: "market_cap_desc",
    per_page: 100,
  });
  const moves = rows.map((r) => ({
    symbol: r.symbol.toUpperCase(),
    name: r.name,
    change: r.price_change_percentage_24h ?? 0,
    turnover: r.market_cap ? (r.total_volume ?? 0) / r.market_cap : 0,
  }));
  const sorted = [...moves].sort((a, b) => b.change - a.change);
  return {
    up: moves.filter((m) => m.change > FLAT).length,
    flat: moves.filter((m) => Math.abs(m.change) <= FLAT).length,
    down: moves.filter((m) => m.change < -FLAT).length,
    total: moves.length,
    best: sorted[0],
    worst: sorted.at(-1)!,
    tokens: moves,
  };
}

const TICKER = [
  "bitcoin",
  "ethereum",
  "solana",
  "jupiter-exchange-solana",
  "bonk",
  "dogwifcoin",
  "pump-fun",
  "official-trump",
  "jito-governance-token",
  "pyth-network",
  "raydium",
  "render-token",
  "popcat",
];

export type TickerPrice = {
  id: string;
  symbol: string;
  image: string;
  price: number;
  change24h: number;
};

export async function getTickerPrices(): Promise<TickerPrice[]> {
  "use cache: remote";
  cacheLife("minutes");
  const rows = await coingecko<
    {
      id: string;
      symbol: string;
      image: string;
      current_price: number;
      price_change_percentage_24h: number | null;
    }[]
  >("/coins/markets", { vs_currency: "usd", ids: TICKER.join(",") });
  const byId = new Map(rows.map((r) => [r.id, r]));
  return TICKER.flatMap((id) => {
    const r = byId.get(id);
    if (!r) return [];
    return [
      {
        id,
        symbol: r.symbol.toUpperCase(),
        image: r.image,
        price: r.current_price,
        change24h: r.price_change_percentage_24h ?? 0,
      },
    ];
  });
}
