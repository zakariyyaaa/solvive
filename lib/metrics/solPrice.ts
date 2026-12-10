import "server-only";
import { cacheLife } from "next/cache";
import { coingecko } from "../coingecko";

type Market = {
  image: string;
  current_price: number;
  market_cap: number;
  total_volume: number;
  ath: number;
  ath_change_percentage: number;
  price_change_percentage_24h_in_currency: number;
  price_change_percentage_7d_in_currency: number;
};

export type PriceRange = "1D" | "7D" | "1M";
export type SolPrice = {
  image: string;
  price: number;
  change24h: number;
  change7d: number;
  marketCap: number;
  volume24h: number;
  dominance: number;
  fromAth: number;
  history: Record<PriceRange, [number, number][]>;
};

const DAYS: Record<PriceRange, number> = { "1D": 1, "7D": 7, "1M": 30 };

export async function getSolPrice(): Promise<SolPrice> {
  "use cache";
  cacheLife("minutes");
  const [[m], global, ...charts] = await Promise.all([
    coingecko<Market[]>("/coins/markets", { vs_currency: "usd", ids: "solana", price_change_percentage: "24h,7d" }),
    coingecko<{ data: { market_cap_percentage: Record<string, number> } }>("/global"),
    ...Object.values(DAYS).map((days) =>
      coingecko<{ prices: [number, number][] }>("/coins/solana/market_chart", { vs_currency: "usd", days }),
    ),
  ]);
  const ranges = Object.keys(DAYS) as PriceRange[];
  return {
    image: m.image,
    price: m.current_price,
    change24h: m.price_change_percentage_24h_in_currency,
    change7d: m.price_change_percentage_7d_in_currency,
    marketCap: m.market_cap,
    volume24h: m.total_volume,
    dominance: global.data.market_cap_percentage.sol ?? 0,
    fromAth: m.ath_change_percentage,
    history: Object.fromEntries(ranges.map((r, i) => [r, charts[i].prices])) as SolPrice["history"],
  };
}
