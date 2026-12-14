import "server-only";
import { cacheLife } from "next/cache";
import { coingecko } from "../coingecko";

import { bandFor } from "../rainbowBands";

export { BANDS, BAND_EDGES, bandFor } from "../rainbowBands";

export type RainbowPoint = { t: number; price: number; trend: number };

export type Rainbow = {
  points: RainbowPoint[];
  sigma: number;
  price: number;
  trend: number;
  z: number;
  band: number;
  lastSeenBelow: number | null;
};

// Log-price against log-time, the usual rainbow model: cheap and transparent,
// and good at saying where price sits relative to its own history.
export function fitRainbow(series: [number, number][]): Rainbow {
  const start = series[0][0];
  const xs = series.map(([t]) => Math.log((t - start) / 86_400_000 + 30));
  const ys = series.map(([, p]) => Math.log(p));
  const n = xs.length;
  const mx = xs.reduce((a, b) => a + b, 0) / n;
  const my = ys.reduce((a, b) => a + b, 0) / n;
  let sxy = 0;
  let sxx = 0;
  for (let i = 0; i < n; i++) {
    sxy += (xs[i] - mx) * (ys[i] - my);
    sxx += (xs[i] - mx) ** 2;
  }
  const b = sxy / sxx;
  const a = my - b * mx;
  const residuals = ys.map((y, i) => y - (a + b * xs[i]));
  const sigma = Math.sqrt(residuals.reduce((s, r) => s + r * r, 0) / n);

  const points = series.map(([t, price], i) => ({
    t,
    price,
    trend: Math.exp(a + b * xs[i]),
  }));
  const last = points[points.length - 1];
  const z = residuals[n - 1] / sigma;

  const monthAgo = last.t - 30 * 86_400_000;
  let lastSeenBelow: number | null = null;
  for (let i = n - 1; i >= 0; i--) {
    if (points[i].t < monthAgo && residuals[i] / sigma <= z) {
      lastSeenBelow = points[i].t;
      break;
    }
  }

  return {
    points,
    sigma,
    price: last.price,
    trend: last.trend,
    z,
    band: bandFor(z),
    lastSeenBelow,
  };
}

export const RAINBOW_COINS = {
  bitcoin: { symbol: "BTC", name: "Bitcoin" },
  ethereum: { symbol: "ETH", name: "Ethereum" },
  solana: { symbol: "SOL", name: "Solana" },
} as const;

export type RainbowCoin = keyof typeof RAINBOW_COINS;

export function isRainbowCoin(id: string | undefined): id is RainbowCoin {
  return !!id && id in RAINBOW_COINS;
}

export async function getRainbow(id: RainbowCoin): Promise<Rainbow> {
  "use cache: remote";
  cacheLife("hours");
  const res = await coingecko<{ prices: [number, number][] }>(
    `/coins/${id}/market_chart`,
    {
      vs_currency: "usd",
      days: "max",
      interval: "daily",
    },
  );
  return fitRainbow(res.prices.filter(([, p]) => p > 0));
}
