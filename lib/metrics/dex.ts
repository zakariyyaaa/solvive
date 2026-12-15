import "server-only";
import { cacheLife } from "next/cache";
import { coingecko, topSolanaPools } from "../coingecko";
import { num } from "../survival";

export type DexShare = {
  id: string;
  name: string;
  image: string | null;
  volume: number;
  share: number;
  pools: number;
  trades: number;
  liquidity: number;
};

// Onchain DEX ids mostly match CoinGecko exchange ids, which carry the logo.
// A DEX CoinGecko doesn't list as an exchange falls back to its initial.
async function dexLogo(id: string) {
  "use cache: remote";
  cacheLife("days");
  try {
    const { image } = await coingecko<{ image?: string }>(`/exchanges/${id}`);
    return image ?? null;
  } catch {
    return null;
  }
}

const PAGES = 5;
const MAX_RESERVE_TO_VOLUME = 50;

export async function getDexDominance(): Promise<{
  dexes: DexShare[];
  poolCount: number;
  total: number;
}> {
  "use cache: remote";
  cacheLife("hours");
  const { pools, dexNames } = await topSolanaPools(PAGES);
  const byDex = new Map<
    string,
    { volume: number; pools: number; trades: number; liquidity: number }
  >();
  for (const p of pools) {
    const id = p.relationships.dex.data.id;
    const cur = byDex.get(id) ?? {
      volume: 0,
      pools: 0,
      trades: 0,
      liquidity: 0,
    };
    const tx = p.attributes.transactions?.h24;
    cur.volume += num(p.attributes.volume_usd.h24);
    cur.pools += 1;
    const reserve = num(p.attributes.reserve_in_usd);
    const volume = num(p.attributes.volume_usd.h24);
    // A pool of a mispriced token can report a billion-dollar reserve on a few
    // million of volume; every pool in this top-volume set turns over far faster.
    if (reserve <= volume * MAX_RESERVE_TO_VOLUME) cur.liquidity += reserve;
    cur.trades += (tx?.buys ?? 0) + (tx?.sells ?? 0);
    byDex.set(id, cur);
  }
  const total = [...byDex.values()].reduce((s, d) => s + d.volume, 0);
  const entries = [...byDex.entries()];
  const logos = await Promise.all(entries.map(([id]) => dexLogo(id)));
  const dexes = entries
    .map(([id, d], i) => ({
      id,
      name: dexNames.get(id) ?? id,
      image: logos[i],
      volume: d.volume,
      share: total ? d.volume / total : 0,
      pools: d.pools,
      trades: d.trades,
      liquidity: d.liquidity,
    }))
    .sort((a, b) => b.volume - a.volume);
  return { dexes, poolCount: pools.length, total };
}
