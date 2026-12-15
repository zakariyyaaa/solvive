import "server-only";
import { cacheLife } from "next/cache";
import { coingecko } from "../coingecko";

// Categories that are Solana-only by definition skip the Solana-ecosystem filter.
const CATEGORIES = [
  { id: "solana-meme-coins", name: "Memes", solanaOnly: true },
  { id: "pump-fun", name: "pump.fun", solanaOnly: true },
  { id: "ai-agents", name: "AI agents", solanaOnly: false },
  { id: "decentralized-finance-defi", name: "DeFi", solanaOnly: false },
  { id: "depin", name: "DePIN", solanaOnly: false },
  { id: "real-world-assets-rwa", name: "RWA", solanaOnly: false },
  { id: "gaming", name: "Gaming", solanaOnly: false },
  { id: "payment-solutions", name: "Payments", solanaOnly: false },
];

const PER_NARRATIVE = 12;

export const WINDOWS = ["24h", "7d", "30d"] as const;
export type Window = (typeof WINDOWS)[number];
type Changes = Record<Window, number | null>;

type Market = {
  id: string;
  symbol: string;
  name: string;
  image: string;
  market_cap: number | null;
  price_change_percentage_24h_in_currency: number | null;
  price_change_percentage_7d_in_currency: number | null;
  price_change_percentage_30d_in_currency: number | null;
};

export type NarrativeCoin = {
  id: string;
  symbol: string;
  image: string;
  marketCap: number;
  change: Changes;
};

export type NarrativePerformance = {
  narratives: { id: string; name: string; coins: NarrativeCoin[] }[];
  benchmarks: { SOL: Changes; BTC: Changes };
};

const changesOf = (m: Market): Changes => ({
  "24h": m.price_change_percentage_24h_in_currency,
  "7d": m.price_change_percentage_7d_in_currency,
  "30d": m.price_change_percentage_30d_in_currency,
});

export async function getNarrativePerformance(): Promise<NarrativePerformance> {
  "use cache: remote";
  cacheLife("hours");
  const base = {
    vs_currency: "usd",
    order: "market_cap_desc",
    per_page: 250,
    price_change_percentage: WINDOWS.join(","),
  };
  const [ecosystem, stablecoins, majors, ...lists] = await Promise.all([
    coingecko<Market[]>("/coins/markets", {
      ...base,
      category: "solana-ecosystem",
    }),
    coingecko<Market[]>("/coins/markets", { ...base, category: "stablecoins" }),
    coingecko<Market[]>("/coins/markets", { ...base, ids: "solana,bitcoin" }),
    ...CATEGORIES.map((c) =>
      coingecko<Market[]>("/coins/markets", { ...base, category: c.id }),
    ),
  ]);
  const onSolana = new Set(ecosystem.map((m) => m.id));
  const stable = new Set(stablecoins.map((m) => m.id));
  const major = (id: string) => {
    const m = majors.find((x) => x.id === id);
    return m ? changesOf(m) : { "24h": null, "7d": null, "30d": null };
  };

  return {
    narratives: CATEGORIES.map((c, i) => ({
      id: c.id,
      name: c.name,
      coins: lists[i]
        .filter(
          (m) =>
            (c.solanaOnly || onSolana.has(m.id)) &&
            m.id !== "solana" &&
            !stable.has(m.id) &&
            (m.market_cap ?? 0) > 0,
        )
        .slice(0, PER_NARRATIVE)
        .map((m) => ({
          id: m.id,
          symbol: m.symbol.toUpperCase(),
          image: m.image,
          marketCap: m.market_cap ?? 0,
          change: changesOf(m),
        })),
    })).filter((n) => n.coins.length > 0),
    benchmarks: { SOL: major("solana"), BTC: major("bitcoin") },
  };
}
