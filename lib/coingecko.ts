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
    price_change_percentage?: { h24: string | null };
    transactions?: { h24?: { buys: number; sells: number } };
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

// Caps calls in flight per server instance, so one cold page load can't burst
// past CoinGecko's per-minute limit on its own.
const MAX_IN_FLIGHT = 6;
let inFlight = 0;
const waiting: (() => void)[] = [];
// After a 429 every call in the instance waits, instead of each one retrying on
// its own clock: separate retries keep the key over the limit for minutes.
let pausedUntil = 0;
const sleep = (ms: number) => new Promise((r) => setTimeout(r, ms));

async function throttled<T>(task: () => Promise<T>): Promise<T> {
  if (inFlight >= MAX_IN_FLIGHT)
    await new Promise<void>((resolve) => waiting.push(resolve));
  while (Date.now() < pausedUntil) await sleep(pausedUntil - Date.now());
  inFlight++;
  try {
    return await task();
  } finally {
    inFlight--;
    waiting.shift()?.();
  }
}

async function get<T>(
  path: string,
  params: Record<string, string | number> = {},
  root = false,
): Promise<T> {
  const key = process.env.COINGECKO_API_KEY;
  const base = root
    ? key
      ? PRO_ROOT
      : PUBLIC_ROOT
    : key
      ? PRO_BASE
      : PUBLIC_BASE;
  const url = new URL(base + path);
  for (const [k, v] of Object.entries(params))
    url.searchParams.set(k, String(v));

  const headers: Record<string, string> = { accept: "application/json" };
  if (key) headers["x-cg-pro-api-key"] = key;

  const backoff = (attempt: number) => sleep(2_000 * (attempt + 1));
  for (let attempt = 0; ; attempt++) {
    let res: Response;
    try {
      res = await throttled(() => fetch(url, { headers, cache: "no-store" }));
    } catch (error) {
      // A report makes ~120 calls, so one dropped connection shouldn't sink it.
      if (attempt < 3) {
        await backoff(attempt);
        continue;
      }
      const cause = (error as { cause?: { code?: string } }).cause?.code;
      throw new Error(
        `CoinGecko unreachable on ${path}${cause ? ` (${cause})` : ""}`,
        {
          cause: error,
        },
      );
    }
    if (res.ok) return (await res.json()) as T;
    // A cold cache fires every card's calls at once and can trip the plan's
    // rate limit; wait out a 429 rather than show an empty card.
    if (res.status === 429 && attempt < 6) {
      const asked = Number(res.headers.get("retry-after")) * 1_000;
      pausedUntil = Math.max(
        pausedUntil,
        Date.now() + Math.min(asked > 0 ? asked : 10_000, 30_000),
      );
      continue;
    }
    if (res.status >= 500 && attempt < 4) {
      await backoff(attempt);
      continue;
    }
    throw new Error(
      `CoinGecko ${res.status} on ${path}: ${(await res.text()).slice(0, 200)}`,
    );
  }
}

export const tokenAddress = (id: string) => id.replace(/^solana_/, "");

export async function megafilterLaunches(
  dex: string,
  minAgeHours: number,
  maxAgeHours: number,
  page: number,
) {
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
  const res = await get<ListResponse<Pool>>(
    `/networks/solana/dexes/${dex}/pools`,
    {
      sort: "h24_tx_count_desc",
      page,
    },
  );
  return res.data;
}

export async function tokensByAddress(
  addresses: string[],
  withTopPools = false,
) {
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

export function coingecko<T>(
  path: string,
  params: Record<string, string | number> = {},
) {
  return get<T>(path, params, true);
}

export async function topSolanaPools(pages: number) {
  const out: { pools: Pool[]; dexNames: Map<string, string> } = {
    pools: [],
    dexNames: new Map(),
  };
  for (let page = 1; page <= pages; page++) {
    const res = await get<
      ListResponse<
        Pool,
        { id: string; type: string; attributes: { name: string } }
      >
    >("/pools/megafilter", {
      networks: "solana",
      sort: "h24_volume_usd_desc",
      include: "dex",
      page,
    });
    out.pools.push(...res.data);
    for (const inc of res.included ?? [])
      if (inc.type === "dex") out.dexNames.set(inc.id, inc.attributes.name);
  }
  return out;
}

export function onchain<T>(
  path: string,
  params: Record<string, string | number> = {},
) {
  return get<T>(path, params);
}

type WalletBalances = {
  data: {
    attributes: {
      total_value_usd: string;
      balances: {
        address: string;
        symbol: string;
        coingecko_coin_id: string | null;
        balance: string;
        value_usd: string;
      }[];
    };
  };
};

type WalletPnl = {
  data: {
    attributes: {
      total_realized_pnl_usd: string | number;
      total_unrealized_pnl_usd: string | number;
      token_stats: {
        address: string;
        realized_pnl_usd: string;
        unrealized_pnl_usd: string | null;
        average_buy_price_usd: string;
        total_buy_usd: string;
      }[];
    };
  };
};

// Wallet balances and PnL exist only on the keyed API (Analyst plan and up).
export function walletBalances(owner: string) {
  return get<WalletBalances>(
    `/onchain/wallets/${owner}/balances`,
    { networks: "solana" },
    true,
  ).then((r) => r.data.attributes);
}

export function walletPnl(owner: string) {
  return get<WalletPnl>(
    `/onchain/wallets/${owner}/pnl`,
    { networks: "solana", per_page: 300 },
    true,
  ).then((r) => r.data.attributes);
}

export type WalletTrade = {
  attributes: {
    block_timestamp: string;
    kind: "buy" | "sell";
    from_token_address: string;
    from_token_amount: string;
    volume_in_usd: string;
    is_anomalous: boolean;
  };
};

export function walletTrades(owner: string, cursor?: string) {
  return get<{ data: WalletTrade[]; meta?: { next_cursor: string | null } }>(
    `/onchain/networks/solana/wallets/${owner}/trades`,
    cursor ? { cursor } : {},
    true,
  );
}
