import "server-only";
import { cacheLife } from "next/cache";
import { coingecko } from "../coingecko";

type Company = {
  name: string;
  symbol: string;
  country: string;
  total_holdings: number;
  total_current_value_usd: number;
  percentage_of_total_supply: number;
};

export type SolTreasuries = {
  totalHoldings: number;
  totalValue: number;
  supplyShare: number;
  companies: (Company & { share: number })[];
};

export async function getSolTreasuries(): Promise<SolTreasuries> {
  "use cache: remote";
  cacheLife("hours");
  const res = await coingecko<{
    total_holdings: number;
    total_value_usd: number;
    market_cap_dominance: number;
    companies: Company[];
  }>("/companies/public_treasury/solana");
  return {
    totalHoldings: res.total_holdings,
    totalValue: res.total_value_usd,
    supplyShare: res.market_cap_dominance,
    companies: res.companies
      .map((c) => ({
        ...c,
        share: res.total_holdings ? c.total_holdings / res.total_holdings : 0,
      }))
      .sort((a, b) => b.total_holdings - a.total_holdings),
  };
}
