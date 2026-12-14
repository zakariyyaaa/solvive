import "server-only";
import { cacheLife } from "next/cache";
import { coingecko } from "../coingecko";

type Market = {
  name: string;
  symbol: string;
  image: string;
  current_price: number;
  price_change_percentage_24h_in_currency: number;
};

export type PriceRange = "1D" | "7D" | "1M";
export type CoinPrice = {
  name: string;
  symbol: string;
  image: string;
  price: number;
  change24h: number;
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
      coingecko<{ prices: [number, number][] }>(`/coins/${id}/market_chart`, {
        vs_currency: "usd",
        days,
      }),
    ),
  ]);
  const ranges = Object.keys(DAYS) as PriceRange[];
  return {
    name: m.name,
    symbol: m.symbol.toUpperCase(),
    image: m.image,
    price: m.current_price,
    change24h: m.price_change_percentage_24h_in_currency,
    history: Object.fromEntries(
      ranges.map((r, i) => [r, charts[i].prices]),
    ) as CoinPrice["history"],
  };
}
