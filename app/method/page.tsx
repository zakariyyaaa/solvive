import type { Metadata } from "next";
import { Card, CardHeader } from "@/components/Card";
import { PageHeader } from "@/components/PageHeader";

export const metadata: Metadata = { title: "Method & sources" };

const SOURCES = [
  [
    "Rainbow Chart",
    "/coins/{id}/market_chart?days=max",
    "Daily price, fitted to a log-log trend with σ bands.",
  ],
  [
    "Memecoin Season",
    "/coins/markets?category=solana-meme-coins",
    "Top 50 Solana memecoins' 7d and 30d returns against SOL's.",
  ],
  [
    "Narrative Rotation",
    "/coins/markets?category=…",
    "Six categories narrowed to Solana-ecosystem coins, stablecoins removed; share now against 7 days ago.",
  ],
  [
    "DEX Dominance",
    "/onchain/pools/megafilter?networks=solana&sort=h24_volume_usd_desc",
    "24h volume of the busiest Solana pools, grouped by DEX.",
  ],
  [
    "Funding & OI",
    "/derivatives + /derivatives/exchanges",
    "SOL perpetuals: funding rate and open interest by venue.",
  ],
  [
    "SOL Treasuries",
    "/companies/public_treasury/solana",
    "Disclosed SOL holdings of public companies.",
  ],
  [
    "Launch to listing",
    "/onchain/pools/megafilter + /coins/list/new",
    "pump.fun launches per day against new CoinGecko listings with a pump.fun mint.",
  ],
  [
    "Wallet Tracker",
    "/onchain/networks/solana/tokens/{token}/top_traders + /onchain/wallets/{address}/balances",
    "Top traders on this week's 10 busiest new PumpSwap tokens, summed by realized PnL.",
  ],
  [
    "Launchpad Survival",
    "/onchain/pools/megafilter + /onchain/networks/solana/tokens/multi",
    "Launch cohorts per launchpad, scored on today's liquidity and volume.",
  ],
  [
    "Your bag",
    "Solana RPC getTokenAccountsByOwner + /onchain/…/tokens/multi?include=top_pools",
    "A wallet's launchpad tokens, alive or dead.",
  ],
  [
    "Wallet PnL",
    "/onchain/wallets/{address}/pnl + /onchain/networks/solana/wallets/{address}/trades",
    "Realized and unrealized PnL; daily realized PnL from each sell against the average buy price.",
  ],
];

export default function MethodPage() {
  return (
    <>
      <PageHeader eyebrow="About" title="Method & sources">
        Every metric is computed on the server from CoinGecko API data and
        cached for an hour. Nothing is stored and no number is typed in by hand.
      </PageHeader>
      <Card className="overflow-x-auto p-0">
        <table className="w-full text-sm md:min-w-2xl">
          <thead>
            <tr className="text-ink-muted border-line border-b text-left text-xs uppercase">
              <th className="px-4 py-3 font-medium md:px-5">Metric</th>
              <th className="hidden px-3 py-3 font-medium md:table-cell">
                CoinGecko endpoint
              </th>
              <th className="px-4 py-3 font-medium md:px-5">
                What it measures
              </th>
            </tr>
          </thead>
          <tbody>
            {SOURCES.map(([metric, endpoint, what]) => (
              <tr
                key={metric}
                className="border-line border-b align-top last:border-0"
              >
                <td className="px-4 py-3 font-medium md:px-5">
                  {metric}
                  <span className="text-ink-muted mt-1 block font-mono text-xs font-normal break-all md:hidden">
                    {endpoint}
                  </span>
                </td>
                <td className="text-ink-secondary hidden px-3 py-3 font-mono text-xs md:table-cell">
                  {endpoint}
                </td>
                <td className="text-ink-secondary px-4 py-3 md:px-5">{what}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </Card>
      <Card>
        <CardHeader eyebrow="Solana" title="Where Solana comes in" />
        <p className="text-ink-secondary mt-2 text-sm">
          All market data is Solana&apos;s: Solana pools, launchpads, ecosystem
          tokens and SOL derivatives. The wallet check connects any Wallet
          Standard Solana wallet and reads its SPL Token and Token-2022 accounts
          over Solana RPC.
        </p>
      </Card>
    </>
  );
}
