import { Suspense } from "react";
import { connection } from "next/server";
import type { Metadata } from "next";
import { Card, CardHeader } from "@/components/Card";
import { PageHeader, Pending, Stat, Unavailable } from "@/components/PageHeader";
import { RainbowChart } from "@/components/charts/RainbowChart";
import { BANDS, BAND_EDGES, getSolRainbow } from "@/lib/metrics/rainbow";
import { shortDate, usd } from "@/lib/format";

export const metadata: Metadata = { title: "SOL Rainbow" };

async function Rainbow() {
  await connection();
  let r;
  try {
    r = await getSolRainbow();
  } catch (e) {
    return <Unavailable error={e} />;
  }
  const band = BANDS[r.band];
  const vsTrend = (r.price / r.trend - 1) * 100;
  return (
    <>
      <PageHeader
        eyebrow="Valuation"
        title={
          <>
            SOL is in the <span style={{ color: `var(--color-${band.colour})` }}>{band.label}</span> band.
          </>
        }
      >
        At {usd(r.price)}, SOL trades {Math.abs(vsTrend).toFixed(0)}% {vsTrend < 0 ? "below" : "above"} its long-run log trend
        of {usd(r.trend)} ({r.z > 0 ? "+" : ""}
        {r.z.toFixed(2)}σ).
        {r.lastSeenBelow && ` The last time it sat this far below trend, outside the past month, was ${shortDate(r.lastSeenBelow)}.`}
      </PageHeader>

      <div className="grid grid-cols-2 gap-5 lg:grid-cols-4">
        <Stat label="SOL price" value={usd(r.price)} />
        <Stat label="Trend value" value={usd(r.trend)} note="log-price on log-time fit" />
        <Stat label="Distance from trend" value={`${r.z > 0 ? "+" : ""}${r.z.toFixed(2)}σ`} note={`σ = ${r.sigma.toFixed(2)} in log price`} />
        <Stat label="Band" value={band.label} note={`${r.band + 1} of ${BANDS.length}`} />
      </div>

      <Card>
        <CardHeader eyebrow="SOL Rainbow" title="SOL price against its log-trend bands" />
        <div className="mt-4">
          <RainbowChart rainbow={r} />
        </div>
        <ul className="mt-4 flex flex-wrap gap-x-5 gap-y-2 text-sm">
          {BANDS.map((b, i) => (
            <li key={b.label} className={`flex items-center gap-2 ${i === r.band ? "text-ink font-semibold" : "text-ink-secondary"}`}>
              <span className="size-2.5 rounded-full" style={{ background: `var(--color-${b.colour})` }} />
              {b.label}
            </li>
          ))}
        </ul>
      </Card>

      <Card>
        <CardHeader eyebrow="Method" title="How the bands are drawn" />
        <p className="text-ink-secondary mt-2 text-sm">
          Daily SOL prices since {shortDate(r.points[0].t)} from CoinGecko&apos;s <code>/coins/solana/market_chart</code>.
          We fit log(price) against log(days since the first price), then measure each day&apos;s distance from that line in
          standard deviations of the residual. Band edges sit at {BAND_EDGES.map((e) => `${e > 0 ? "+" : ""}${e}σ`).join(", ")}.
          It describes where price sits against its own history; it does not predict it.
        </p>
      </Card>
    </>
  );
}

export default function RainbowPage() {
  return (
    <Suspense fallback={<Pending label="Fitting the SOL trend…" />}>
      <Rainbow />
    </Suspense>
  );
}
