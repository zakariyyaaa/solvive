export type Launchpad = {
  dex: string;
  name: string;
  site: string;
  mintSuffix?: string;
  // CoinGecko coin whose logo stands in for the launchpad's.
};

export const LAUNCHPADS: Launchpad[] = [
  {
    dex: "pump-fun",
    name: "pump.fun",
    site: "https://pump.fun",
    mintSuffix: "pump",
  },
  {
    dex: "letsbonk-fun",
    name: "LetsBonk",
    site: "https://letsbonk.fun",
    mintSuffix: "bonk",
  },
  { dex: "bags-fm", name: "Bags", site: "https://bags.fm", mintSuffix: "BAGS" },
  {
    dex: "meteora-dbc",
    name: "Meteora DBC",
    site: "https://www.meteora.ag",
  },
  {
    dex: "raydium-launchlab",
    name: "Raydium LaunchLab",
    site: "https://raydium.io/launchpad",
  },
];

export const COHORT_DAYS = [1, 2, 3, 5, 7] as const;
export type CohortDay = (typeof COHORT_DAYS)[number];

export const ALIVE_RULE = {
  minLiquidityUsd: 5_000,
  minVolume24hUsd: 1_000,
} as const;

export function launchpadByDex(dex: string | undefined) {
  return LAUNCHPADS.find((l) => l.dex === dex);
}

export function launchpadByMint(mint: string) {
  return LAUNCHPADS.find((l) => l.mintSuffix && mint.endsWith(l.mintSuffix));
}
