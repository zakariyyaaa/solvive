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
  // False for a pump.fun token CoinGecko has not listed: the page is built from onchain data.
  listed: boolean;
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
  // CoinGecko leaves these null for young tokens; null shows as a dash, not 0%.
  changes: { label: string; value: number | null }[];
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
    listed: true,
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
      { label: "24h", value: m.price_change_percentage_24h },
      { label: "7d", value: m.price_change_percentage_7d },
      { label: "30d", value: m.price_change_percentage_30d },
      { label: "1y", value: m.price_change_percentage_1y },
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

export const isMint = (id: string) => /^[1-9A-HJ-NP-Za-km-z]{32,44}$/.test(id);

// A listed token has a CoinGecko page of its own; the mint route sends readers there.
export async function coinIdForMint(mint: string): Promise<string | null> {
  "use cache: remote";
  cacheLife("days");
  try {
    const c = await coingecko<{ id: string }>(`/coins/solana/contract/${mint}`);
    return c.id;
  } catch {
    return null;
  }
}

type OnchainToken = {
  data: {
    attributes: {
      address: string;
      name: string;
      symbol: string;
      image_url: string | null;
      price_usd: string | null;
      fdv_usd: string | null;
      market_cap_usd: string | null;
      normalized_total_supply: string | null;
      volume_usd: { h24: string | null };
    };
  };
};

export async function getTokenByMint(mint: string): Promise<TokenDetail> {
  "use cache: remote";
  cacheLife("minutes");
  const { data } = await onchain<OnchainToken>(
    `/networks/solana/tokens/${mint}`,
  );
  const a = data.attributes;
  const fdv = a.fdv_usd ? num(a.fdv_usd) : null;
  return {
    id: mint,
    listed: false,
    name: a.name,
    symbol: a.symbol.toUpperCase(),
    image: a.image_url && a.image_url !== "missing.png" ? a.image_url : "",
    rank: null,
    categories: [],
    about: "",
    website: null,
    twitter: null,
    explorer: `https://solscan.io/token/${mint}`,
    solanaAddress: mint,
    watchers: 0,
    bullish: null,
    price: num(a.price_usd),
    changes: [],
    // pump.fun mints its whole supply at launch, so the cap is the fully diluted value.
    marketCap: a.market_cap_usd ? num(a.market_cap_usd) : (fdv ?? 0),
    fdv,
    volume: num(a.volume_usd.h24),
    ath: 0,
    fromAth: 0,
    athDate: null,
    circulating: null,
    maxSupply: a.normalized_total_supply
      ? num(a.normalized_total_supply)
      : null,
  };
}
