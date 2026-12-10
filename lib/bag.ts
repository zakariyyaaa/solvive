import "server-only";
import { tokensByAddress } from "./coingecko";
import { launchpadByDex, launchpadByMint } from "./launchpads";
import { isAlive, num } from "./survival";

const TOKEN_PROGRAMS = [
  "TokenkegQfeZyiNwAJbNbGKPFXCWuBvf9Ss623VQ5DA",
  "TokenzQdBNbLqP5VEhdkAS6EPFLC1PHnBqCXEpPxuEb",
];
const MAX_MINTS = 90;

export type BagToken = {
  address: string;
  symbol: string;
  name: string;
  imageUrl: string | null;
  launchpad: string;
  launchpadName: string;
  createdAt: string | null;
  liquidityUsd: number;
  volume24hUsd: number;
  graduated: boolean | null;
  alive: boolean;
};

export type Bag = {
  owner: string;
  mintsHeld: number;
  checked: number;
  launchpadTokens: BagToken[];
};

export const isSolanaAddress = (s: string) => /^[1-9A-HJ-NP-Za-km-z]{32,44}$/.test(s);

type TokenAccount = {
  account: { data: { parsed: { info: { mint: string; tokenAmount: { uiAmount: number | null } } } } };
};

async function heldMints(owner: string) {
  const rpc = process.env.SOLANA_RPC_URL || "https://api.mainnet-beta.solana.com";
  const lists = await Promise.all(
    TOKEN_PROGRAMS.map(async (programId) => {
      const res = await fetch(rpc, {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({
          jsonrpc: "2.0",
          id: 1,
          method: "getTokenAccountsByOwner",
          params: [owner, { programId }, { encoding: "jsonParsed" }],
        }),
        cache: "no-store",
      });
      const json = (await res.json()) as { result?: { value: TokenAccount[] }; error?: { message: string } };
      if (json.error) throw new Error(`Solana RPC: ${json.error.message}`);
      return json.result?.value ?? [];
    }),
  );
  const mints = new Set<string>();
  for (const acc of lists.flat()) {
    const info = acc.account.data.parsed.info;
    if ((info.tokenAmount.uiAmount ?? 0) > 0) mints.add(info.mint);
  }
  return [...mints];
}

export async function readBag(owner: string): Promise<Bag> {
  const mints = await heldMints(owner);
  const checked = mints.slice(0, MAX_MINTS);
  const { tokens, pools } = await tokensByAddress(checked, true);
  const poolById = new Map(pools.map((p) => [p.id, p]));

  const launchpadTokens: BagToken[] = [];
  for (const t of tokens) {
    const a = t.attributes;
    const topPools = (t.relationships?.top_pools?.data ?? []).flatMap((r) => poolById.get(r.id) ?? []);
    const lp =
      launchpadByMint(a.address) ??
      topPools.map((p) => launchpadByDex(p.relationships.dex.data.id)).find(Boolean);
    if (!lp) continue;

    const created = topPools.map((p) => p.attributes.pool_created_at).sort()[0] ?? null;
    const liquidityUsd = Math.max(num(a.total_reserve_in_usd), ...topPools.map((p) => num(p.attributes.reserve_in_usd)));
    const volume24hUsd = num(a.volume_usd.h24);
    launchpadTokens.push({
      address: a.address,
      symbol: a.symbol,
      name: a.name,
      imageUrl: a.image_url && a.image_url !== "missing.png" ? a.image_url : null,
      launchpad: lp.dex,
      launchpadName: lp.name,
      createdAt: created,
      liquidityUsd,
      volume24hUsd,
      graduated: a.launchpad_details ? a.launchpad_details.completed : null,
      alive: isAlive({ liquidityUsd, volume24hUsd }),
    });
  }
  launchpadTokens.sort((x, y) => Number(y.alive) - Number(x.alive) || y.liquidityUsd - x.liquidityUsd);
  return { owner, mintsHeld: mints.length, checked: checked.length, launchpadTokens };
}
