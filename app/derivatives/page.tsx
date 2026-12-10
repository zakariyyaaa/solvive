import { Suspense } from "react";
import { connection } from "next/server";
import type { Metadata } from "next";
import { Card, CardHeader } from "@/components/Card";
import { PageHeader, Pending, Stat, Unavailable } from "@/components/PageHeader";
import { BarList } from "@/components/charts/BarList";
import { getSolDerivatives } from "@/lib/metrics/derivatives";
import { usd } from "@/lib/format";

export const metadata: Metadata = { title: "Funding & OI" };

const rate = (r: number) => `${r >= 0 ? "+" : ""}${r.toFixed(4)}%`;

async function Derivatives() {
  await connection();
  let d;
  try {
    d = await getSolDerivatives();
  } catch (e) {
    return <Unavailable error={e} />;
  }
  const leader = d.perps[0];
  const longsPay = d.weightedFunding >= 0;
  // A thousandth of a percent either way is noise next to the default 0.01% rate.
  const flat = Math.abs(d.weightedFunding) < 0.001;
  return (
    <>
      <PageHeader
        eyebrow="Positioning"
        title={
          <>
            {flat ? "SOL funding is flat" : longsPay ? "Longs pay shorts on SOL perps" : "Shorts pay longs on SOL perps"}:{" "}
            <span className={flat ? "text-ink-secondary" : longsPay ? "text-alive" : "text-dead"}>{rate(d.weightedFunding)}</span>{" "}
            per funding period.
          </>
        }
      >
        Open-interest-weighted funding across {d.perps.length} SOL perpetuals, holding {usd(d.openInterest)} of open interest.{" "}
        {leader.market} alone carries {(leader.share * 100).toFixed(0)}%.
      </PageHeader>
      <div className="grid grid-cols-2 gap-5 lg:grid-cols-4">
        <Stat label="OI-weighted funding" value={rate(d.weightedFunding)} />
        <Stat label="Open interest" value={usd(d.openInterest)} />
        <Stat label="Largest venue" value={leader.market} note={`${(leader.share * 100).toFixed(1)}% of OI`} />
        <Stat label="Perpetuals tracked" value={d.perps.length} />
      </div>
      <div className="grid gap-5 lg:grid-cols-2">
        <Card>
          <CardHeader eyebrow="Funding rate" title="By venue" />
          <div className="mt-4">
            <BarList
              diverging
              bars={d.perps.map((p) => ({
                key: p.market + p.symbol,
                label: p.market,
                value: p.fundingRate,
                display: rate(p.fundingRate),
                colour: p.fundingRate >= 0 ? "alive" : "dead",
              }))}
            />
          </div>
        </Card>
        <Card>
          <CardHeader eyebrow="Open interest" title="Share by venue" />
          <div className="mt-4">
            <BarList
              bars={d.perps.map((p) => ({
                key: p.market + p.symbol,
                label: p.market,
                value: p.openInterest,
                display: usd(p.openInterest),
                colour: "accent",
              }))}
            />
          </div>
        </Card>
      </div>
      <p className="text-ink-muted text-xs">
        Source: CoinGecko <code>/derivatives</code>, perpetual contracts indexed to SOL with open interest reported. Funding is
        each venue&apos;s current rate as CoinGecko reports it; venues settle on different schedules. Open interest is as each venue reports it, so smaller venues may be
        overstated.
      </p>
    </>
  );
}

export default function DerivativesPage() {
  return (
    <Suspense fallback={<Pending label="Reading SOL perpetuals…" />}>
      <Derivatives />
    </Suspense>
  );
}
