import "server-only";
import { cacheLife } from "next/cache";
import { coingecko, onchain } from "../coingecko";
import { num } from "../survival";

// SOL has no mint of its own; its pools trade wrapped SOL.
const WRAPPED_SOL = "So11111111111111111111111111111111111111112";

type Usd = { usd?: number | null };

type CoinDetail = {
  id: string;
  name: string;
  symbol: string;
  image: { large: string };
  market_cap_rank: number | null;
  categories: string[];
  description: { en: string };
  platforms: Record<string, string>;
  links: {
    homepage: string[];
    twitter_screen_name: string | null;
    blockchain_site: string[];
  };
  watchlist_portfolio_users: number | null;
  sentiment_votes_up_percentage: number | null;
  market_data: {
    current_price: Usd;
    market_cap: Usd;
    fully_diluted_valuation: Usd;
    total_volume: Usd;
    ath: Usd;
    ath_change_percentage: Usd;
    ath_date: { usd?: string };
    atl: Usd;
    circulating_supply: number | null;
    total_supply: number | null;
    max_supply: number | null;
    price_change_percentage_24h: number | null;
    price_change_percentage_7d: number | null;
    price_change_percentage_30d: number | null;
    price_change_percentage_1y: number | null;
  };
};

export type TokenDetail = {
  id: string;
  name: string;
  symbol: string;
  image: string;
  rank: number | null;
  categories: string[];
  about: string;
  website: string | null;
  twitter: string | null;
  explorer: string | null;
  solanaAddress: string | null;
  watchers: number;
  bullish: number | null;
  price: number;
  changes: { label: string; value: number }[];
  marketCap: number;
  fdv: number | null;
  volume: number;
  ath: number;
  fromAth: number;
  athDate: string | null;
  circulating: number | null;
  maxSupply: number | null;
};

// Descriptions arrive as HTML with inline links; keep the first two sentences as plain text.
function excerpt(html: string) {
  const text = html
    .replace(/<[^>]+>/g, "")
    .replace(/\s+/g, " ")
    .trim();
  const sentences = text.match(/[^.!?]+[.!?]+/g) ?? [text];
  return sentences.slice(0, 2).join("").trim();
}

export async function getToken(id: string): Promise<TokenDetail> {
  "use cache: remote";
  cacheLife("minutes");
  const c = await coingecko<CoinDetail>(`/coins/${id}`, {
    localization: "false",
    tickers: "false",
    community_data: "false",
    developer_data: "false",
    sparkline: "false",
  });
  const m = c.market_data;
  const solanaAddress =
    c.id === "solana" ? WRAPPED_SOL : c.platforms.solana || null;
  return {
    id: c.id,
    name: c.name,
    symbol: c.symbol.toUpperCase(),
    image: c.image.large,
    rank: c.market_cap_rank,
    categories: c.categories.filter(Boolean),
    about: excerpt(c.description.en ?? ""),
    website: c.links.homepage.find(Boolean) ?? null,
    twitter: c.links.twitter_screen_name || null,
    explorer:
      c.links.blockchain_site.find(
        (u) => u.includes("solscan") || u.includes("solana.fm"),
      ) ??
      c.links.blockchain_site.find(Boolean) ??
      null,
    solanaAddress,
    watchers: c.watchlist_portfolio_users ?? 0,
    bullish: c.sentiment_votes_up_percentage,
    price: m.current_price.usd ?? 0,
    changes: [
      { label: "24h", value: m.price_change_percentage_24h ?? 0 },
      { label: "7d", value: m.price_change_percentage_7d ?? 0 },
      { label: "30d", value: m.price_change_percentage_30d ?? 0 },
      { label: "1y", value: m.price_change_percentage_1y ?? 0 },
    ],
    marketCap: m.market_cap.usd ?? 0,
    fdv: m.fully_diluted_valuation.usd ?? null,
    volume: m.total_volume.usd ?? 0,
    ath: m.ath.usd ?? 0,
    fromAth: m.ath_change_percentage.usd ?? 0,
    athDate: m.ath_date.usd ?? null,
    circulating: m.circulating_supply,
    maxSupply: m.max_supply,
  };
}

type RawPool = {
  id: string;
  attributes: {
    name: string;
    reserve_in_usd: string | null;
    volume_usd: { h24: string | null };
    price_change_percentage: { h24: string | null };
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

export async function getTokenPools(address: string): Promise<TokenPool[]> {
  "use cache: remote";
  cacheLife("minutes");
  const res = await onchain<{
    data: RawPool[];
    included?: { id: string; type: string; attributes: { name: string } }[];
  }>(`/networks/solana/tokens/${address}/pools`, { include: "dex" });
  const names = new Map(
    (res.included ?? [])
      .filter((i) => i.type === "dex")
      .map((i) => [i.id, i.attributes.name]),
  );
  return res.data
    .map((p) => {
      const dex = p.relationships.dex.data.id;
      return {
        id: p.id,
        name: p.attributes.name,
        dex: names.get(dex) ?? dex,
        liquidity: num(p.attributes.reserve_in_usd),
        volume: num(p.attributes.volume_usd.h24),
        change24h: num(p.attributes.price_change_percentage.h24),
      };
    })
    .sort((a, b) => b.volume - a.volume)
    .slice(0, 8);
}
