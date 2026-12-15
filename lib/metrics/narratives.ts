import "server-only";
import { cacheLife } from "next/cache";
import { coingecko } from "../coingecko";

const NARRATIVES = [
  { id: "solana-meme-coins", name: "Memes" },
  { id: "ai-agents", name: "AI agents" },
  { id: "decentralized-finance-defi", name: "DeFi" },
  { id: "depin", name: "DePIN" },
  { id: "real-world-assets-rwa", name: "RWA" },
  { id: "payment-solutions", name: "Payments" },
];

type Market = {
  id: string;
  symbol: string;
  name: string;
  image: string;
  market_cap: number | null;
  price_change_percentage_7d_in_currency: number | null;
};

export type Narrative = {
  id: string;
  name: string;
  marketCap: number;
  change7d: number;
  share: number;
  sharePrev: number;
  coins: number;
  leaders: {
    id: string;
    symbol: string;
    name: string;
    image: string;
    change7d: number;
  }[];
};

export async function getNarratives(): Promise<{
  narratives: Narrative[];
  total: number;
}> {
  "use cache: remote";
  cacheLife("hours");
  const base = {
    vs_currency: "usd",
    order: "market_cap_desc",
    per_page: 250,
    price_change_percentage: "7d",
  };
  const [ecosystem, stablecoins, ...lists] = await Promise.all([
    coingecko<Market[]>("/coins/markets", {
      ...base,
      category: "solana-ecosystem",
    }),
    coingecko<Market[]>("/coins/markets", { ...base, category: "stablecoins" }),
    ...NARRATIVES.map((n) =>
      coingecko<Market[]>("/coins/markets", { ...base, category: n.id }),
    ),
  ]);
  const onSolana = new Set(ecosystem.map((m) => m.id));
  // Stablecoins sit in Payments and RWA but hold a peg; they are not a narrative.
  const stable = new Set(stablecoins.map((m) => m.id));

  const raw = NARRATIVES.map((n, i) => {
    // Cross-chain categories are narrowed to coins CoinGecko also tags as Solana ecosystem.
    const coins = lists[i].filter(
      (m) =>
        (n.id === "solana-meme-coins" || onSolana.has(m.id)) &&
        m.id !== "solana" &&
        !stable.has(m.id) &&
        (m.market_cap ?? 0) > 0,
    );
    const now = coins.reduce((s, m) => s + (m.market_cap ?? 0), 0);
    const prev = coins.reduce(
      (s, m) =>
        s +
        (m.market_cap ?? 0) /
          (1 + (m.price_change_percentage_7d_in_currency ?? 0) / 100),
      0,
    );
    const leaders = [...coins]
      .filter((m) => m.price_change_percentage_7d_in_currency !== null)
      .sort(
        (a, b) =>
          b.price_change_percentage_7d_in_currency! -
          a.price_change_percentage_7d_in_currency!,
      )
      .slice(0, 3)
      .map((m) => ({
        id: m.id,
        symbol: m.symbol.toUpperCase(),
        name: m.name,
        image: m.image,
        change7d: m.price_change_percentage_7d_in_currency!,
      }));
    return { ...n, now, prev, coins: coins.length, leaders };
  });

  const total = raw.reduce((s, r) => s + r.now, 0);
  const totalPrev = raw.reduce((s, r) => s + r.prev, 0);
  const narratives = raw
    .map((r) => ({
      id: r.id,
      name: r.name,
      marketCap: r.now,
      change7d: r.prev ? (r.now / r.prev - 1) * 100 : 0,
      share: total ? r.now / total : 0,
      sharePrev: totalPrev ? r.prev / totalPrev : 0,
      coins: r.coins,
      leaders: r.leaders,
    }))
    .sort((a, b) => b.share - b.sharePrev - (a.share - a.sharePrev));
  return { narratives, total };
}
