import { ALIVE_RULE } from "./launchpads";

export type Sample = {
  address: string;
  symbol: string;
  name: string;
  imageUrl: string | null;
  createdAt: string;
  liquidityUsd: number;
  volume24hUsd: number;
  fdvUsd: number;
  graduated: boolean | null;
};

export type CohortStat = {
  days: number;
  sampled: number;
  alive: number;
  aliveRate: number;
  interval: [number, number];
  graduated: number;
  graduatedKnown: number;
  survivors: Sample[];
};

export function isAlive(s: Pick<Sample, "liquidityUsd" | "volume24hUsd">) {
  return (
    s.liquidityUsd >= ALIVE_RULE.minLiquidityUsd &&
    s.volume24hUsd >= ALIVE_RULE.minVolume24hUsd
  );
}

// Wilson score interval: honest error bars for a rate measured on a small sample.
export function wilson(
  successes: number,
  n: number,
  z = 1.96,
): [number, number] {
  if (n === 0) return [0, 0];
  const p = successes / n;
  const denom = 1 + (z * z) / n;
  const centre = (p + (z * z) / (2 * n)) / denom;
  const half =
    (z * Math.sqrt((p * (1 - p)) / n + (z * z) / (4 * n * n))) / denom;
  return [Math.max(0, centre - half), Math.min(1, centre + half)];
}

export function summarise(days: number, samples: Sample[]): CohortStat {
  const alive = samples.filter(isAlive);
  const known = samples.filter((s) => s.graduated !== null);
  return {
    days,
    sampled: samples.length,
    alive: alive.length,
    aliveRate: samples.length ? alive.length / samples.length : 0,
    interval: wilson(alive.length, samples.length),
    graduated: known.filter((s) => s.graduated).length,
    graduatedKnown: known.length,
    survivors: [...alive]
      .sort((a, b) => b.liquidityUsd - a.liquidityUsd)
      .slice(0, 3),
  };
}

export const num = (v: string | null | undefined) => {
  const n = v == null ? 0 : Number(v);
  return Number.isFinite(n) ? n : 0;
};
