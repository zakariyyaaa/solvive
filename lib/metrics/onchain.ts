import "server-only";
import { cacheLife } from "next/cache";
import { onchain } from "../coingecko";
import { num } from "../survival";

type Window = { buys: number; sells: number };

type RawPool = {
  id: string;
  attributes: {
    name: string;
    pool_created_at: string;
    volume_usd: { h24: string | null };
    price_change_percentage: { h24: string | null };
    transactions: { h24: Window };
  };
  relationships: {
    dex: { data: { id: string } };
    base_token?: { data: { id: string } };
  };
};

type Included = {
  id: string;
  type: string;
  attributes: { name: string; image_url?: string | null };
};
type Res = { data: RawPool[]; included?: Included[] };

function dexNames(included: Included[] = []) {
  return new Map(
    included
      .filter((i) => i.type === "dex")
      .map((i) => [i.id, i.attributes.name]),
  );
}

export type TrendingPool = {
  id: string;
  name: string;
  dex: string;
  volume: number;
  change24h: number;
  image: string | null;
  buys: number;
  sells: number;
};

export async function getTrendingPools(): Promise<TrendingPool[]> {
  "use cache: remote";
  cacheLife("minutes");
  const res = await onchain<Res>("/networks/solana/trending_pools", {
    include: "dex,base_token",
    duration: "24h",
  });
  const names = dexNames(res.included);
  const images = new Map(
    (res.included ?? [])
      .filter(
        (i) =>
          i.type === "token" &&
          i.attributes.image_url &&
          !i.attributes.image_url.includes("missing"),
      )
      .map((i) => [i.id, i.attributes.image_url!]),
  );
  return res.data.map((p) => {
    const dex = p.relationships.dex.data.id;
    return {
      id: p.id,
      name: p.attributes.name,
      dex: names.get(dex) ?? dex,
      volume: num(p.attributes.volume_usd.h24),
      change24h: num(p.attributes.price_change_percentage.h24),
      image: images.get(p.relationships.base_token?.data.id ?? "") ?? null,
      buys: p.attributes.transactions.h24.buys,
      sells: p.attributes.transactions.h24.sells,
    };
  });
}

export type BuyPressure = { dex: string; buys: number; sells: number }[];

export function buyPressureByDex(pools: TrendingPool[]): BuyPressure {
  const byDex = new Map<string, { buys: number; sells: number }>();
  for (const p of pools) {
    const cur = byDex.get(p.dex) ?? { buys: 0, sells: 0 };
    cur.buys += p.buys;
    cur.sells += p.sells;
    byDex.set(p.dex, cur);
  }
  return [...byDex.entries()]
    .map(([dex, v]) => ({ dex, ...v }))
    .sort((a, b) => b.buys + b.sells - (a.buys + a.sells));
}

export type Launches = {
  sampled: number;
  minutes: number;
  perMinute: number;
  launchpads: { id: string; name: string; count: number; share: number }[];
};

const NEW_POOL_PAGES = 3;

export async function getNewLaunches(): Promise<Launches> {
  "use cache: remote";
  cacheLife("minutes");
  const pages = await Promise.all(
    Array.from({ length: NEW_POOL_PAGES }, (_, i) =>
      onchain<Res>("/networks/solana/new_pools", {
        include: "dex",
        page: i + 1,
      }),
    ),
  );
  const pools = pages.flatMap((p) => p.data);
  const names = dexNames(pages.flatMap((p) => p.included ?? []));
  const times = pools.map((p) => Date.parse(p.attributes.pool_created_at));
  const minutes = Math.max(
    (Math.max(...times) - Math.min(...times)) / 60_000,
    1,
  );
  const counts = new Map<string, number>();
  for (const p of pools) {
    const id = p.relationships.dex.data.id;
    counts.set(id, (counts.get(id) ?? 0) + 1);
  }
  const launchpads = [...counts.entries()]
    .map(([id, count]) => ({
      id,
      name: names.get(id) ?? id,
      count,
      share: count / pools.length,
    }))
    .sort((a, b) => b.count - a.count);
  return {
    sampled: pools.length,
    minutes,
    perMinute: pools.length / minutes,
    launchpads,
  };
}
