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
import { getSolDerivatives, type Perp } from "@/lib/metrics/derivatives";
import { Logo } from "@/components/Logo";
import { usd } from "@/lib/format";
import { CoinGeckoLink } from "@/components/Attribution";
import { Reveal } from "@/components/Reveal";

export const metadata: Metadata = { title: "Funding & OI" };

function VenueLabel({ perp }: { perp: Perp }) {
  return (
    <span className="flex min-w-0 items-center gap-2.5">
      <Logo src={perp.image} label={perp.venue} className="size-5" />
      <span className="truncate">{perp.venue}</span>
    </span>
  );
}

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
            {flat
              ? "SOL funding is flat"
              : longsPay
                ? "Longs pay shorts on SOL perps"
                : "Shorts pay longs on SOL perps"}
            :{" "}
            <span
              className={
                flat
                  ? "text-ink-secondary"
                  : longsPay
                    ? "text-alive"
                    : "text-dead"
              }
            >
              {rate(d.weightedFunding)}
            </span>
          </>
        }
      >
        {usd(d.openInterest)} OI across {d.perps.length} perps. {leader.venue}{" "}
        holds {(leader.share * 100).toFixed(0)}
        %.
      </PageHeader>
      <div className="grid grid-cols-2 tiles lg:grid-cols-4">
        <Stat label="OI-weighted funding" value={rate(d.weightedFunding)} />
        <Stat label="Open interest" value={usd(d.openInterest)} />
        <Stat
          label="Largest venue"
          value={leader.venue}
          note={`${(leader.share * 100).toFixed(1)}% of OI`}
        />
        <Stat label="Perpetuals tracked" value={d.perps.length} />
      </div>
      <div className="grid grid-cols-1 tiles lg:grid-cols-2">
        <BarPanel
          eyebrow="Funding rate"
          title="By venue"
          labelHeader="Venue"
          valueHeader="Funding"
          diverging
          rows={d.perps.map((p) => ({
            key: p.market + p.symbol,
            label: <VenueLabel perp={p} />,
            value: p.fundingRate,
            display: rate(p.fundingRate),
            colour: p.fundingRate >= 0 ? "alive" : "dead",
          }))}
        />
        <BarPanel
          eyebrow="Open interest"
          title="Share by venue"
          labelHeader="Venue"
          valueHeader="Open interest"
          rows={d.perps.map((p) => ({
            key: p.market + p.symbol,
            label: <VenueLabel perp={p} />,
            value: p.openInterest,
            display: usd(p.openInterest),
            colour: "accent",
          }))}
        />
      </div>
      <p className="text-ink-muted text-xs">
        Source: <CoinGeckoLink /> <code>/derivatives</code>. Venues self-report
        OI and settle funding on different schedules.
      </p>
    </>
  );
}

export default function DerivativesPage() {
  return (
    <Suspense fallback={<Pending label="Reading SOL perpetuals…" />}>
      <Reveal>
        <Derivatives />
      </Reveal>
    </Suspense>
  );
}
