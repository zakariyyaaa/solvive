import "server-only";

// The Analyst plan serves GeckoTerminal's onchain data under /onchain with a key.
// Without a key we fall back to GeckoTerminal's public API, which has the same
// JSON:API shapes but no megafilter, so the report runs in a labelled preview mode.
const PRO_BASE = "https://pro-api.coingecko.com/api/v3/onchain";
const PUBLIC_BASE = "https://api.geckoterminal.com/api/v2";
const PRO_ROOT = "https://pro-api.coingecko.com/api/v3";
const PUBLIC_ROOT = "https://api.coingecko.com/api/v3";

export type DataSource = "coingecko" | "public-preview";

export function dataSource(): DataSource {
  return process.env.COINGECKO_API_KEY ? "coingecko" : "public-preview";
}

export type Pool = {
  id: string;
  attributes: {
    address: string;
    name: string;
    pool_created_at: string;
    reserve_in_usd: string | null;
    fdv_usd: string | null;
    volume_usd: { h24: string | null };
  };
  relationships: {
    base_token: { data: { id: string } };
    dex: { data: { id: string } };
  };
};

export type Token = {
  id: string;
  attributes: {
    address: string;
    name: string;
    symbol: string;
    image_url: string | null;
    fdv_usd: string | null;
    total_reserve_in_usd: string | null;
    volume_usd: { h24: string | null };
    launchpad_details?: {
      completed: boolean;
      completed_at: string | null;
      graduation_percentage: number | null;
    } | null;
  };
  relationships?: { top_pools?: { data: { id: string }[] } };
};

type ListResponse<T, I = Pool> = { data: T[]; included?: I[] };

async function get<T>(path: string, params: Record<string, string | number> = {}, root = false): Promise<T> {
  const key = process.env.COINGECKO_API_KEY;
  const base = root ? (key ? PRO_ROOT : PUBLIC_ROOT) : key ? PRO_BASE : PUBLIC_BASE;
  const url = new URL(base + path);
  for (const [k, v] of Object.entries(params)) url.searchParams.set(k, String(v));

  const headers: Record<string, string> = { accept: "application/json" };
  if (key) headers["x-cg-pro-api-key"] = key;

  for (let attempt = 0; ; attempt++) {
    const res = await fetch(url, { headers, cache: "no-store" });
    if (res.ok) return (await res.json()) as T;
    // The public API allows ~30 calls a minute; back off instead of failing the report.
    if (res.status === 429 && attempt < 4) {
      await new Promise((r) => setTimeout(r, 2_000 * (attempt + 1)));
      continue;
    }
    throw new Error(`CoinGecko ${res.status} on ${path}: ${(await res.text()).slice(0, 200)}`);
  }
}

export const tokenAddress = (id: string) => id.replace(/^solana_/, "");

export async function megafilterLaunches(dex: string, minAgeHours: number, maxAgeHours: number, page: number) {
  const res = await get<ListResponse<Pool>>("/pools/megafilter", {
    networks: "solana",
    dexes: dex,
    sort: "pool_created_at_desc",
    pool_created_hour_min: minAgeHours,
    pool_created_hour_max: maxAgeHours,
    page,
  });
  return res.data;
}

export async function activeDexPools(dex: string, page: number) {
  const res = await get<ListResponse<Pool>>(`/networks/solana/dexes/${dex}/pools`, {
    sort: "h24_tx_count_desc",
    page,
  });
  return res.data;
}

export async function tokensByAddress(addresses: string[], withTopPools = false) {
  const out: { tokens: Token[]; pools: Pool[] } = { tokens: [], pools: [] };
  for (let i = 0; i < addresses.length; i += 30) {
    const chunk = addresses.slice(i, i + 30);
    const res = await get<ListResponse<Token, Pool>>(
      `/networks/solana/tokens/multi/${chunk.join(",")}`,
      withTopPools ? { include: "top_pools" } : {},
    );
    out.tokens.push(...res.data);
    out.pools.push(...(res.included ?? []));
  }
  return out;
}

export function coingecko<T>(path: string, params: Record<string, string | number> = {}) {
  return get<T>(path, params, true);
}

export async function topSolanaPools(pages: number) {
  const out: { pools: Pool[]; dexNames: Map<string, string> } = { pools: [], dexNames: new Map() };
  for (let page = 1; page <= pages; page++) {
    const res = await get<ListResponse<Pool, { id: string; type: string; attributes: { name: string } }>>(
      "/pools/megafilter",
      { networks: "solana", sort: "h24_volume_usd_desc", include: "dex", page },
    );
    out.pools.push(...res.data);
    for (const inc of res.included ?? []) if (inc.type === "dex") out.dexNames.set(inc.id, inc.attributes.name);
  }
  return out;
}
