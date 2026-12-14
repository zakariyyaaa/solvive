import { Suspense } from "react";
import { connection } from "next/server";
import type { Metadata } from "next";
import { Card, CardHeader } from "@/components/Card";
import {
  PageHeader,
  Pending,
  Stat,
  Unavailable,
} from "@/components/PageHeader";
import { RainbowChart } from "@/components/charts/RainbowChart";
import Link from "next/link";
import {
  BANDS,
  BAND_EDGES,
  getRainbow,
  isRainbowCoin,
  RAINBOW_COINS,
  type RainbowCoin,
} from "@/lib/metrics/rainbow";
import { shortDate, usd } from "@/lib/format";
import { Reveal } from "@/components/Reveal";

export const metadata: Metadata = { title: "Rainbow Chart" };

type Search = Promise<{ coin?: string }>;

function CoinPicker({ active }: { active: RainbowCoin }) {
  return (
    <nav aria-label="Coin" className="flex gap-1">
      {(Object.keys(RAINBOW_COINS) as RainbowCoin[]).map((id) => (
        <Link
          key={id}
          href={id === "bitcoin" ? "/rainbow" : `/rainbow?coin=${id}`}
          scroll={false}
          aria-current={id === active ? "page" : undefined}
          className={`border px-3 py-1 font-mono text-xs transition-colors ${
            id === active
              ? "bg-surface-pill border-line-strong text-accent"
              : "border-line text-ink-muted hover:text-ink"
          }`}
        >
          {RAINBOW_COINS[id].symbol}
        </Link>
      ))}
    </nav>
  );
}

async function Rainbow({ searchParams }: { searchParams: Search }) {
  await connection();
  const { coin } = await searchParams;
  const id: RainbowCoin = isRainbowCoin(coin) ? coin : "bitcoin";
  const { symbol } = RAINBOW_COINS[id];
  let r;
  try {
    r = await getRainbow(id);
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
            {symbol} is in the <span className="text-accent">{band.label}</span>{" "}
            band.
          </>
        }
      >
        {usd(r.price)}, {Math.abs(vsTrend).toFixed(0)}%{" "}
        {vsTrend < 0 ? "below" : "above"} trend ({r.z > 0 ? "+" : ""}
        {r.z.toFixed(2)}σ).
        {r.lastSeenBelow && ` Last this low: ${shortDate(r.lastSeenBelow)}.`}
      </PageHeader>

      <div className="grid grid-cols-2 tiles lg:grid-cols-4">
        <Stat label={`${symbol} price`} value={usd(r.price)} />
        <Stat
          label="Trend value"
          value={usd(r.trend)}
          note="log-price on log-time fit"
        />
        <Stat
          label="Distance from trend"
          value={`${r.z > 0 ? "+" : ""}${r.z.toFixed(2)}σ`}
          note={`σ = ${r.sigma.toFixed(2)} in log price`}
        />
        <Stat
          label="Band"
          value={band.label}
          note={`${r.band + 1} of ${BANDS.length}`}
        />
      </div>

      <Card>
        <CardHeader eyebrow={`${symbol} Rainbow`} title="Price vs trend bands">
          <CoinPicker active={id} />
        </CardHeader>
        <div className="mt-4">
          <RainbowChart key={id} rainbow={r} label={symbol} />
        </div>
        <ul className="mt-4 flex flex-wrap gap-x-5 gap-y-2 text-sm">
          {BANDS.map((b, i) => (
            <li
              key={b.label}
              className={`flex items-center gap-2 ${i === r.band ? "text-ink font-semibold" : "text-ink-secondary"}`}
            >
              <span
                className="size-2.5"
                style={{ background: `var(--color-${b.colour})` }}
              />
              {b.label}
            </li>
          ))}
        </ul>
      </Card>

      <Card>
        <CardHeader eyebrow="Method" title="How it's drawn" />
        <p className="text-ink-secondary mt-2 text-sm">
          Daily prices since {shortDate(r.points[0].t)} from{" "}
          <code>/coins/{id}/market_chart</code>, log-price fit on log-time.
          Bands at{" "}
          {BAND_EDGES.map((e) => `${e > 0 ? "+" : ""}${e}σ`).join(", ")}.
          Descriptive, not a forecast.
        </p>
      </Card>
    </>
  );
}

export default function RainbowPage({
  searchParams,
}: {
  searchParams: Search;
}) {
  return (
    <Suspense fallback={<Pending label="Fitting the trend…" />}>
      <Reveal>
        <Rainbow searchParams={searchParams} />
      </Reveal>
    </Suspense>
  );
}
