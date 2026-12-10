import "server-only";
import { cacheLife } from "next/cache";
import { coingecko } from "../coingecko";

type Contract = {
  market: string;
  symbol: string;
  index_id: string;
  contract_type: string;
  funding_rate: number | null;
  open_interest: number | null;
  volume_24h: number | null;
  basis: number | null;
};

export type Perp = { market: string; symbol: string; fundingRate: number; openInterest: number; volume: number; share: number };

export type SolDerivatives = { perps: Perp[]; openInterest: number; weightedFunding: number };

export async function getSolDerivatives(): Promise<SolDerivatives> {
  "use cache";
  cacheLife("hours");
  const all = await coingecko<Contract[]>("/derivatives");
  const perps = all.filter(
    (c) => c.index_id === "SOL" && c.contract_type === "perpetual" && (c.open_interest ?? 0) > 0 && c.funding_rate !== null,
  );
  const openInterest = perps.reduce((s, c) => s + c.open_interest!, 0);
  const weightedFunding = openInterest
    ? perps.reduce((s, c) => s + c.funding_rate! * c.open_interest!, 0) / openInterest
    : 0;
  return {
    openInterest,
    weightedFunding,
    perps: perps
      .map((c) => ({
        market: c.market,
        symbol: c.symbol,
        fundingRate: c.funding_rate!,
        openInterest: c.open_interest!,
        volume: c.volume_24h ?? 0,
        share: openInterest ? c.open_interest! / openInterest : 0,
      }))
      .sort((a, b) => b.openInterest - a.openInterest),
  };
}
