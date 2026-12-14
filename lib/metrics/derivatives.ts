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

type Exchange = { name: string; image: string | null };

export type Perp = {
  market: string;
  // The venue without CoinGecko's "(Futures)" tag: every row here is a perp.
  venue: string;
  image: string | null;
  symbol: string;
  fundingRate: number;
  openInterest: number;
  volume: number;
  share: number;
};

export type SolDerivatives = {
  perps: Perp[];
  openInterest: number;
  weightedFunding: number;
};

export async function getSolDerivatives(): Promise<SolDerivatives> {
  "use cache: remote";
  cacheLife("hours");
  const [all, exchanges] = await Promise.all([
    coingecko<Contract[]>("/derivatives"),
    coingecko<Exchange[]>("/derivatives/exchanges", { per_page: "250" }).catch(
      () => [] as Exchange[],
    ),
  ]);
  const logos = new Map(exchanges.map((e) => [e.name, e.image]));
  const perps = all.filter(
    (c) =>
      c.index_id === "SOL" &&
      c.contract_type === "perpetual" &&
      (c.open_interest ?? 0) > 0 &&
      c.funding_rate !== null,
  );
  const openInterest = perps.reduce((s, c) => s + c.open_interest!, 0);
  const weightedFunding = openInterest
    ? perps.reduce((s, c) => s + c.funding_rate! * c.open_interest!, 0) /
      openInterest
    : 0;
  return {
    openInterest,
    weightedFunding,
    perps: perps
      .map((c) => ({
        market: c.market,
        venue: c.market.replace(/\s*\(?Futures\)?$/i, ""),
        image: logos.get(c.market) ?? null,
        symbol: c.symbol,
        fundingRate: c.funding_rate!,
        openInterest: c.open_interest!,
        volume: c.volume_24h ?? 0,
        share: openInterest ? c.open_interest! / openInterest : 0,
      }))
      .sort((a, b) => b.openInterest - a.openInterest),
  };
}
