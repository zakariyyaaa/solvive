import { Suspense } from "react";
import { connection } from "next/server";
import type { Metadata } from "next";
import {
  PageHeader,
  Pending,
  Stat,
  Unavailable,
} from "@/components/PageHeader";
import { BarPanel } from "@/components/BarPanel";
import { getSolTreasuries } from "@/lib/metrics/treasuries";
import { compact, usd } from "@/lib/format";
import { CoinGeckoLink } from "@/components/Attribution";
import { Reveal } from "@/components/Reveal";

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
  return (
    <>
      <PageHeader
        eyebrow="Holders"
        title={
          <>
            <span className="text-accent">{compact(t.totalHoldings)} SOL</span>{" "}
            held by {t.companies.length} companies.
          </>
        }
      >
        {usd(t.totalValue)}, {t.supplyShare.toFixed(2)}% of supply. {top.name}{" "}
        holds {(top.share * 100).toFixed(0)}%.
      </PageHeader>
      <div className="grid grid-cols-2 tiles lg:grid-cols-4">
        <Stat label="SOL held" value={compact(t.totalHoldings)} />
        <Stat label="Value" value={usd(t.totalValue)} />
        <Stat label="Share of supply" value={`${t.supplyShare.toFixed(2)}%`} />
        <Stat label="Companies" value={t.companies.length} />
      </div>
      <BarPanel
        eyebrow="Concentration"
        title="SOL held, by company"
        labelHeader="Company"
        valueHeader="SOL held"
        extraHeaders={["Value", "Share"]}
        share={false}
        rows={t.companies.slice(0, 15).map((c) => ({
          key: c.symbol + c.name,
          label: (
            <span>
              <span className="font-medium">{c.name}</span>{" "}
              <span className="text-ink-muted text-xs">{c.symbol}</span>
            </span>
          ),
          value: c.total_holdings,
          display: compact(c.total_holdings),
          colour: "accent",
          cells: [
            usd(c.total_current_value_usd),
            `${(c.share * 100).toFixed(1)}%`,
          ],
        }))}
      />
      <p className="text-ink-muted text-xs">
        Source: <CoinGeckoLink /> <code>/companies/public_treasury/solana</code>
        . Holdings as disclosed by each company.
      </p>
    </>
  );
}

export default function TreasuriesPage() {
  return (
    <Suspense fallback={<Pending label="Loading corporate SOL holdings…" />}>
      <Reveal>
        <Treasuries />
      </Reveal>
    </Suspense>
  );
}
