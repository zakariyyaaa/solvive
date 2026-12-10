import "server-only";
import { cacheLife } from "next/cache";
import { topSolanaPools } from "../coingecko";
import { num } from "../survival";

export type DexShare = { id: string; name: string; volume: number; share: number; pools: number };

const PAGES = 5;

export async function getDexDominance(): Promise<{ dexes: DexShare[]; poolCount: number; total: number }> {
  "use cache";
  cacheLife("hours");
  const { pools, dexNames } = await topSolanaPools(PAGES);
  const byDex = new Map<string, { volume: number; pools: number }>();
  for (const p of pools) {
    const id = p.relationships.dex.data.id;
    const cur = byDex.get(id) ?? { volume: 0, pools: 0 };
    cur.volume += num(p.attributes.volume_usd.h24);
    cur.pools += 1;
    byDex.set(id, cur);
  }
  const total = [...byDex.values()].reduce((s, d) => s + d.volume, 0);
  const dexes = [...byDex.entries()]
    .map(([id, d]) => ({ id, name: dexNames.get(id) ?? id, volume: d.volume, share: total ? d.volume / total : 0, pools: d.pools }))
    .sort((a, b) => b.volume - a.volume);
  return { dexes, poolCount: pools.length, total };
}
