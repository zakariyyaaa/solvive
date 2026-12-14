import "server-only";
import { cacheLife } from "next/cache";
import { coingecko } from "../coingecko";

type TrendingCoin = {
  item: {
    id: string;
    name: string;
    symbol: string;
    market_cap_rank: number | null;
    small: string;
    data: { price: number; price_change_percentage_24h: { usd?: number } };
  };
};

type TrendingCategory = {
  id: number;
  name: string;
  slug: string;
  coins_count: string;
  market_cap_1h_change: number;
  top_3_coins_images: string[];
  data: {
    market_cap: number;
    market_cap_change_percentage_24h: { usd?: number };
  };
};

export type Trending = {
  coins: {
    id: string;
    name: string;
    symbol: string;
    image: string;
    rank: number | null;
    price: number;
    change24h: number;
    solana: boolean;
  }[];
  categories: {
    id: number;
    name: string;
    coins: number;
    marketCap: number;
    change1h: number;
    change24h: number;
    images: string[];
  }[];
};

export async function getTrending(): Promise<Trending> {
  "use cache: remote";
  cacheLife("minutes");
  const res = await coingecko<{
    coins: TrendingCoin[];
    categories: TrendingCategory[];
  }>("/search/trending");
  const ids = res.coins.map((c) => c.item.id);
  // /coins/markets with both ids and a category returns only the ids that sit in that category.
  const onSolana = await coingecko<{ id: string }[]>("/coins/markets", {
    vs_currency: "usd",
    category: "solana-ecosystem",
    ids: ids.join(","),
  });
  const solana = new Set(onSolana.map((c) => c.id));
  return {
    coins: res.coins.map(({ item }) => ({
      id: item.id,
      name: item.name,
      symbol: item.symbol.toUpperCase(),
      image: item.small,
      rank: item.market_cap_rank,
      price: item.data.price,
      change24h: item.data.price_change_percentage_24h.usd ?? 0,
      solana: solana.has(item.id),
    })),
    categories: res.categories.map((c) => ({
      id: c.id,
      name: c.name,
      coins: Number(c.coins_count),
      marketCap: c.data.market_cap,
      change1h: c.market_cap_1h_change,
      change24h: c.data.market_cap_change_percentage_24h.usd ?? 0,
      images: c.top_3_coins_images,
    })),
  };
}

const SOLANA_TOKENS = [
  "solana",
  "bonk",
  "jupiter-exchange-solana",
  "dogwifcoin",
  "official-trump",
  "pump-fun",
  "pyth-network",
  "raydium",
  "jito-governance-token",
  "render-token",
  "popcat",
];

export type CrowdToken = {
  id: string;
  name: string;
  symbol: string;
  image: string;
  watchers: number;
  bullish: number;
};

export async function getSolanaCrowd(): Promise<CrowdToken[]> {
  "use cache: remote";
  cacheLife("hours");
  const results = await Promise.allSettled(
    SOLANA_TOKENS.map((id) =>
      coingecko<{
        id: string;
        name: string;
        symbol: string;
        image: { small: string };
        watchlist_portfolio_users: number | null;
        sentiment_votes_up_percentage: number | null;
      }>(`/coins/${id}`, {
        localization: "false",
        tickers: "false",
        market_data: "false",
        community_data: "false",
        developer_data: "false",
        sparkline: "false",
      }),
    ),
  );
  return results
    .flatMap((r) => (r.status === "fulfilled" ? [r.value] : []))
    .map((c) => ({
      id: c.id,
      name: c.name,
      symbol: c.symbol.toUpperCase(),
      image: c.image.small,
      watchers: c.watchlist_portfolio_users ?? 0,
      bullish: c.sentiment_votes_up_percentage ?? 0,
    }))
    .sort((a, b) => b.watchers - a.watchers);
}
