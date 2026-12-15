import "server-only";
import { cacheLife } from "next/cache";
import { coingecko } from "../coingecko";

type Market = {
  name: string;
  symbol: string;
  image: string;
  current_price: number;
  market_cap: number | null;
  price_change_percentage_24h_in_currency: number | null;
};

export type PriceRange = string;
export type CoinPrice = {
  name: string;
  symbol: string;
  image: string;
  price: number;
  marketCap: number | null;
  // Market cap history when CoinGecko has one, else price history.
  metric: "cap" | "price";
  // Null for young tokens: CoinGecko has no 24h of history for them yet.
  change24h: number | null;
  ranges: PriceRange[];
  history: Record<PriceRange, [number, number][]>;
};

const DAYS: Record<PriceRange, number> = { "1D": 1, "7D": 7, "1M": 30 };

export async function getCoinPrice(id: string): Promise<CoinPrice> {
  "use cache: remote";
  cacheLife("minutes");
  const [[m], ...charts] = await Promise.all([
    coingecko<Market[]>("/coins/markets", {
      vs_currency: "usd",
      ids: id,
      price_change_percentage: "24h",
    }),
    ...Object.values(DAYS).map((days) =>
      coingecko<{
        prices: [number, number][];
        market_caps: [number, number][];
      }>(`/coins/${id}/market_chart`, {
        vs_currency: "usd",
        days,
      }),
    ),
  ]);
  const ranges = Object.keys(DAYS) as PriceRange[];
  // A token's first cap readings can be -1 before CoinGecko knows its supply.
  const caps = charts.map((c) => c.market_caps.filter(([, v]) => v > 0));
  const metric = caps.every((c) => c.length > 1) ? "cap" : "price";
  return {
    name: m.name,
    symbol: m.symbol.toUpperCase(),
    image: m.image,
    price: m.current_price,
    marketCap: m.market_cap || null,
    metric,
    change24h: m.price_change_percentage_24h_in_currency,
    ranges,
    history: Object.fromEntries(
      ranges.map((r, i) => [r, metric === "cap" ? caps[i] : charts[i].prices]),
    ) as CoinPrice["history"],
  };
}
