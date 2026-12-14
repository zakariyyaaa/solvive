import "server-only";
import { cacheLife } from "next/cache";
import { coingecko } from "../coingecko";

type Market = {
  id: string;
  symbol: string;
  name: string;
  image: string;
  market_cap: number;
  price_change_percentage_7d_in_currency: number | null;
  price_change_percentage_30d_in_currency: number | null;
};

export type SeasonRow = {
  id: string;
  symbol: string;
  name: string;
  image: string;
  marketCap: number;
  change: number;
  beatsSol: boolean;
};

export type MemecoinSeason = {
  window: "7d" | "30d";
  index: number;
  solChange: number;
  rows: SeasonRow[];
  label: "Memecoin season" | "SOL season" | "No season";
};

const TOP_N = 50;

function seasonFor(
  markets: Market[],
  sol: Market,
  window: "7d" | "30d",
): MemecoinSeason {
  const pick = (m: Market) =>
    window === "7d"
      ? m.price_change_percentage_7d_in_currency
      : m.price_change_percentage_30d_in_currency;
  const solChange = pick(sol) ?? 0;
  const rows = markets
    .filter((m) => pick(m) !== null)
    .map((m) => ({
      id: m.id,
      symbol: m.symbol.toUpperCase(),
      name: m.name,
      image: m.image,
      marketCap: m.market_cap,
      change: pick(m)!,
      beatsSol: pick(m)! > solChange,
    }))
    .sort((a, b) => b.change - a.change);
  const index = rows.length
    ? Math.round((rows.filter((r) => r.beatsSol).length / rows.length) * 100)
    : 0;
  return {
    window,
    index,
    solChange,
    rows,
    label:
      index >= 75
        ? "Memecoin season"
        : index <= 25
          ? "SOL season"
          : "No season",
  };
}

export async function getMemecoinSeason() {
  "use cache: remote";
  cacheLife("hours");
  const params = {
    vs_currency: "usd",
    order: "market_cap_desc",
    price_change_percentage: "7d,30d",
  };
  const [memes, [sol]] = await Promise.all([
    coingecko<Market[]>("/coins/markets", {
      ...params,
      category: "solana-meme-coins",
      per_page: TOP_N,
    }),
    coingecko<Market[]>("/coins/markets", { ...params, ids: "solana" }),
  ]);
  return { d30: seasonFor(memes, sol, "30d"), d7: seasonFor(memes, sol, "7d") };
}
