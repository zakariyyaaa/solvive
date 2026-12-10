import { Suspense } from "react";
import { connection } from "next/server";
import type { Metadata } from "next";
import { Card, CardHeader } from "@/components/Card";
import { PageHeader, Pending, Stat, Unavailable } from "@/components/PageHeader";
import { BarList } from "@/components/charts/BarList";
import { getSolTreasuries } from "@/lib/metrics/treasuries";
import { compact, usd } from "@/lib/format";

export const metadata: Metadata = { title: "SOL Treasuries" };

async function Treasuries() {
  await connection();
  let t;
  try {
    t = await getSolTreasuries();
  } catch (e) {
    return <Unavailable error={e} />;
  }
  const top = t.companies[0];
  const top3 = t.companies.slice(0, 3).reduce((s, c) => s + c.share, 0);
  return (
    <>
      <PageHeader
        eyebrow="Holders"
        title={
          <>
            {t.companies.length} public companies hold <span className="text-accent">{compact(t.totalHoldings)} SOL</span>,{" "}
            {t.supplyShare.toFixed(2)}% of supply.
          </>
        }
      >
        Worth {usd(t.totalValue)} today. {top.name} holds {(top.share * 100).toFixed(0)}% of it; the top three hold{" "}
        {(top3 * 100).toFixed(0)}%.
      </PageHeader>
      <div className="grid grid-cols-2 gap-5 lg:grid-cols-4">
        <Stat label="SOL held" value={compact(t.totalHoldings)} />
        <Stat label="Value" value={usd(t.totalValue)} />
        <Stat label="Share of supply" value={`${t.supplyShare.toFixed(2)}%`} />
        <Stat label="Companies" value={t.companies.length} />
      </div>
      <Card>
        <CardHeader eyebrow="Concentration" title="SOL held, by company" />
        <div className="mt-4">
          <BarList
            bars={t.companies.slice(0, 15).map((c) => ({
              key: c.symbol + c.name,
              label: (
                <span>
                  <span className="font-medium">{c.name}</span> <span className="text-ink-muted text-xs">{c.symbol}</span>
                </span>
              ),
              value: c.total_holdings,
              display: compact(c.total_holdings),
              colour: "accent",
            }))}
          />
        </div>
      </Card>
      <p className="text-ink-muted text-xs">
        Source: CoinGecko <code>/companies/public_treasury/solana</code>. Holdings as disclosed by each company.
      </p>
    </>
  );
}

export default function TreasuriesPage() {
  return (
    <Suspense fallback={<Pending label="Loading corporate SOL holdings…" />}>
      <Treasuries />
    </Suspense>
  );
}
