import { Suspense } from "react";
import { connection } from "next/server";
import type { Metadata } from "next";
import Link from "next/link";
import { PageHeader, Pending, Unavailable } from "@/components/PageHeader";
import { Card, CardHeader } from "@/components/Card";
import { BarPanel } from "@/components/BarPanel";
import {
  getSolanaCrowd,
  getTrending,
  type Trending,
} from "@/lib/metrics/community";
import { compact, signedPct, usd } from "@/lib/format";
import { CoinGeckoLink } from "@/components/Attribution";
import { Reveal } from "@/components/Reveal";

export const metadata: Metadata = { title: "Community" };

const smallUsd = new Intl.NumberFormat("en-US", {
  style: "currency",
  currency: "USD",
  maximumSignificantDigits: 4,
});
const fullUsd = new Intl.NumberFormat("en-US", {
  style: "currency",
  currency: "USD",
  minimumFractionDigits: 2,
});
const price = (n: number) => (n >= 1 ? fullUsd.format(n) : smallUsd.format(n));

function Change({ value }: { value: number }) {
  return (
    <span className={value >= 0 ? "text-alive" : "text-dead"}>
      {signedPct(value)}
    </span>
  );
}

function TrendingTable({ coins }: { coins: Trending["coins"] }) {
  return (
    <Card className="flex flex-col gap-3">
      <CardHeader eyebrow="Most searched, 24h" title="Trending on CoinGecko" />
      <div className="overflow-x-auto">
        <table className="w-full text-sm">
          <thead className="text-ink-muted text-left text-xs">
            <tr className="border-line border-b">
              <th className="hidden py-2 pr-3 font-normal sm:table-cell">#</th>
              <th className="py-2 pr-3 font-normal">Coin</th>
              <th className="py-2 pr-3 text-right font-normal">Price</th>
              <th className="py-2 pr-3 text-right font-normal">24h</th>
              <th className="hidden py-2 text-right font-normal sm:table-cell">
                Mcap rank
              </th>
            </tr>
          </thead>
          <tbody className="divide-line divide-y">
            {coins.map((c, i) => (
              <tr
                key={c.id}
                className="hover:bg-surface-pill transition-colors"
              >
                <td className="text-ink-muted hidden py-2.5 pr-3 font-mono text-xs sm:table-cell">
                  {i + 1}
                </td>
                <td className="w-full max-w-0 py-2.5 pr-3 sm:w-auto sm:max-w-none">
                  <span className="flex min-w-0 items-center gap-2.5 sm:min-w-48">
                    {/* eslint-disable-next-line @next/next/no-img-element */}
                    <img src={c.image} alt="" className="size-5 shrink-0" />
                    <Link
                      href={`/token/${c.id}`}
                      className="hover:text-accent truncate font-medium transition-colors"
                    >
                      {c.name}
                    </Link>
                    <span className="text-ink-muted hidden text-xs sm:inline">
                      {c.symbol}
                    </span>
                    {c.solana && (
                      <span className="border-accent text-accent shrink-0 border px-1.5 text-xs leading-5">
                        Solana
                      </span>
                    )}
                  </span>
                </td>
                <td className="py-2.5 pr-3 text-right font-mono">
                  {price(c.price)}
                </td>
                <td className="py-2.5 pr-3 text-right font-mono">
                  <Change value={c.change24h} />
                </td>
                <td className="text-ink-secondary hidden py-2.5 text-right font-mono sm:table-cell">
                  {c.rank ? `#${c.rank}` : "—"}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </Card>
  );
}

function TrendingCategories({
  categories,
}: {
  categories: Trending["categories"];
}) {
  return (
    <section aria-labelledby="categories">
      <div className="mb-3 flex flex-col gap-0.5">
        <h2 id="categories" className="text-lg font-semibold tracking-tight">
          Trending categories
        </h2>
        <p className="text-ink-muted text-sm">
          Narratives people are searching.
        </p>
      </div>
      <div className="grid grid-cols-1 tiles md:grid-cols-2 xl:grid-cols-3">
        {categories.map((c) => (
          <div
            key={c.id}
            className="bg-surface border-line flex flex-col gap-3 border p-4"
          >
            <div className="flex items-center justify-between gap-3">
              <p className="line-clamp-2 min-w-0 leading-snug font-semibold">
                {c.name}
              </p>
              <span className="flex shrink-0 gap-1">
                {c.images.map((src) => (
                  // eslint-disable-next-line @next/next/no-img-element
                  <img
                    key={src}
                    src={src}
                    alt=""
                    className="border-line-strong bg-surface size-9 border"
                  />
                ))}
              </span>
            </div>
            <p className="font-mono text-2xl font-semibold tracking-tight">
              {usd(c.marketCap)}
            </p>
            <p className="text-ink-muted font-mono text-xs">
              24h <Change value={c.change24h} />, 1h{" "}
              <Change value={c.change1h} />, {c.coins} coins
            </p>
          </div>
        ))}
      </div>
    </section>
  );
}

async function Community() {
  await connection();
  let trending, crowd;
  try {
    [trending, crowd] = await Promise.all([getTrending(), getSolanaCrowd()]);
  } catch (e) {
    return <Unavailable error={e} />;
  }
  const onSolana = trending.coins.filter((c) => c.solana).length;
  return (
    <>
      <PageHeader
        eyebrow="Community"
        title={
          <>
            <span className="text-accent">
              {onSolana} of {trending.coins.length}
            </span>{" "}
            trending coins are on Solana.
          </>
        }
      >
        What CoinGecko users searched in the last 24h, and how many watch each
        Solana token.
      </PageHeader>
      <TrendingCategories categories={trending.categories} />
      <TrendingTable coins={trending.coins} />
      <BarPanel
        eyebrow="Crowd"
        title="Watchlists, Solana tokens"
        labelHeader="Token"
        valueHeader="Watchlists"
        extraHeaders={["Bullish"]}
        share={false}
        rows={crowd.map((c) => ({
          key: c.id,
          label: (
            <span className="flex items-center gap-2">
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img src={c.image} alt="" className="size-4" />
              <Link
                href={`/token/${c.id}`}
                className="hover:text-accent font-medium transition-colors"
              >
                {c.name}
              </Link>{" "}
              <span className="text-ink-muted text-xs">{c.symbol}</span>
            </span>
          ),
          value: c.watchers,
          display: compact(c.watchers),
          colour: "accent",
          cells: [`${c.bullish.toFixed(0)}%`],
        }))}
      />
      <p className="text-ink-muted text-xs">
        Source: <CoinGeckoLink /> <code>/search/trending</code>,{" "}
        <code>/coins/markets</code> (Solana ecosystem check) and{" "}
        <code>/coins/{"{id}"}</code> (watchlists, sentiment votes).
      </p>
    </>
  );
}

export default function CommunityPage() {
  return (
    <Suspense
      fallback={<Pending label="Loading what the crowd is watching…" />}
    >
      <Reveal>
        <Community />
      </Reveal>
    </Suspense>
  );
}
