import "server-only";
import { cacheLife } from "next/cache";
import {
  coingecko,
  onchain,
  tokensByAddress,
  walletBalances,
  type Pool,
  type Token,
} from "./coingecko";
import { num } from "./survival";

const NEW_TOKENS = 10;
const TRADERS = 50;
const LEADERS = 10;
const HOLDS = 4;
const WEEK = 7 * 86_400_000;

type TopTraders = {
  data: {
    attributes: {
      traders: {
        address: string;
        realized_pnl_usd: string;
      }[];
    };
  };
};

export type Holding = { address: string; symbol: string; image: string | null };

export type Leader = {
  address: string;
  pnlUsd: number;
  balanceUsd: number | null;
  holds: Holding[];
};

const image = (t?: Token) =>
  t?.attributes.image_url && t.attributes.image_url !== "missing.png"
    ? t.attributes.image_url
    : null;

// Tokens born this week on PumpSwap, busiest first. Their all-time PnL is this
// week's PnL, which CoinGecko doesn't offer per wallet directly. Only realized
// PnL counts: unrealized PnL on a days-old token swings with one trade.
async function newTokens() {
  const res = await onchain<{ data: Pool[] }>(
    "/networks/solana/dexes/pumpswap/pools",
    { sort: "h24_volume_usd_desc" },
  );
  const since = Date.now() - WEEK;
  return res.data
    .filter((p) => Date.parse(p.attributes.pool_created_at) >= since)
    .map((p) => p.relationships.base_token.data.id.replace(/^solana_/, ""))
    .slice(0, NEW_TOKENS);
}

export async function weeklyLeaders(): Promise<Leader[]> {
  "use cache: remote";
  cacheLife({ stale: 300, revalidate: 900, expire: 3600 });

  const tokens = await newTokens();
  const lists = await Promise.all(
    tokens.map((t) =>
      onchain<TopTraders>(`/networks/solana/tokens/${t}/top_traders`, {
        sort: "realized_pnl_usd_desc",
        traders: TRADERS,
      })
        .then((r) => r.data.attributes.traders)
        .catch(() => []),
    ),
  );
  const pnl = new Map<string, number>();
  for (const trader of lists.flat())
    pnl.set(
      trader.address,
      (pnl.get(trader.address) ?? 0) + num(trader.realized_pnl_usd),
    );
  const top = [...pnl]
    .filter(([, usd]) => usd > 0)
    .sort((a, b) => b[1] - a[1])
    .slice(0, LEADERS);

  const balances = await Promise.all(
    top.map(([address]) => walletBalances(address).catch(() => null)),
  );
  const held = balances.map((b) =>
    (b?.balances ?? [])
      .filter((x) => num(x.value_usd) >= 1)
      .sort((x, y) => num(y.value_usd) - num(x.value_usd))
      .slice(0, HOLDS),
  );
  const mints = [...new Set(held.flat().map((h) => h.address))];
  const coinIds = [
    ...new Set(held.flat().flatMap((h) => h.coingecko_coin_id ?? [])),
  ];
  // Onchain data has no image for some majors (wrapped SOL); their coin has one.
  const [onchainMeta, coins] = await Promise.all([
    mints.length
      ? tokensByAddress(mints)
          .then((r) => r.tokens)
          .catch(() => [])
      : [],
    coinIds.length
      ? coingecko<{ id: string; image: string }[]>("/coins/markets", {
          vs_currency: "usd",
          ids: coinIds.join(","),
        }).catch(() => [])
      : [],
  ]);
  const meta = new Map(onchainMeta.map((t) => [t.attributes.address, t]));
  const coinImage = new Map(coins.map((c) => [c.id, c.image]));

  return top.map(([address, pnlUsd], i) => ({
    address,
    pnlUsd,
    balanceUsd: balances[i] ? num(balances[i].total_value_usd) : null,
    holds: held[i].map((h) => ({
      address: h.address,
      symbol: h.symbol,
      image:
        image(meta.get(h.address)) ??
        (h.coingecko_coin_id ? coinImage.get(h.coingecko_coin_id) : null) ??
        null,
    })),
  }));
}
