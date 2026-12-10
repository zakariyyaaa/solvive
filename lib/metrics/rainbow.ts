import "server-only";
import { cacheLife } from "next/cache";
import { coingecko } from "../coingecko";

export const BANDS = [
  { label: "Deep value", colour: "band-1" },
  { label: "Cheap", colour: "band-2" },
  { label: "Below trend", colour: "band-3" },
  { label: "On trend", colour: "band-4" },
  { label: "Above trend", colour: "band-5" },
  { label: "Expensive", colour: "band-6" },
  { label: "Overheated", colour: "band-7" },
] as const;

// Band edges in standard deviations of the log-price residual around the trend.
export const BAND_EDGES = [-1.5, -0.9, -0.3, 0.3, 0.9, 1.5];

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

export function bandFor(z: number) {
  const i = BAND_EDGES.findIndex((e) => z < e);
  return i === -1 ? BAND_EDGES.length : i;
}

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

  const points = series.map(([t, price], i) => ({ t, price, trend: Math.exp(a + b * xs[i]) }));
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

  return { points, sigma, price: last.price, trend: last.trend, z, band: bandFor(z), lastSeenBelow };
}

export async function getSolRainbow(): Promise<Rainbow> {
  "use cache";
  cacheLife("hours");
  const res = await coingecko<{ prices: [number, number][] }>("/coins/solana/market_chart", {
    vs_currency: "usd",
    days: "max",
    interval: "daily",
  });
  return fitRainbow(res.prices.filter(([, p]) => p > 0));
}
