import { Suspense, type ReactNode } from "react";
import { connection } from "next/server";
import { notFound } from "next/navigation";
import type { Metadata } from "next";
import { ArrowUpRight } from "lucide-react";
import { Pending, Unavailable } from "@/components/PageHeader";
import { Card, CardHeader } from "@/components/Card";
import { PriceCard } from "@/components/PriceCard";
import { NewsCard } from "@/components/NewsCard";
import { getToken, getTokenPools, type TokenDetail } from "@/lib/metrics/token";
import { getCoinPrice } from "@/lib/metrics/coinPrice";
import { getCoinNews } from "@/lib/metrics/news";
import { compact, shortDate, signedPct, usd } from "@/lib/format";
import { Trend } from "@/components/Trend";
import { CoinGeckoLink } from "@/components/Attribution";
import { Reveal } from "@/components/Reveal";

export const metadata: Metadata = { title: "Token" };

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

function Row({ label, children }: { label: string; children: ReactNode }) {
  return (
    <div className="flex items-baseline justify-between gap-3 py-2">
      <dt className="text-ink-muted text-sm">{label}</dt>
      <dd className="text-right font-mono text-sm">{children}</dd>
    </div>
  );
}

function Header({ t }: { t: TokenDetail }) {
  return (
    <div className="flex flex-wrap items-end gap-4 pt-2">
      <div className="flex items-center gap-4">
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img src={t.image} alt="" className="size-14" />
        <div>
          <div className="flex flex-wrap items-center gap-2">
            <h1 className="text-3xl font-semibold tracking-tight">{t.name}</h1>
            <span className="text-ink-muted font-mono">{t.symbol}</span>
            {t.rank && (
              <span className="bg-surface-pill text-ink-secondary px-2 font-mono text-xs leading-6">
                #{t.rank}
              </span>
            )}
            {t.solanaAddress && (
              <span className="border-accent text-accent border px-1.5 text-xs leading-5">
                Solana
              </span>
            )}
          </div>
          {t.solanaAddress && (
            <p
              className="text-ink-muted mt-1 font-mono text-xs"
              title={t.solanaAddress}
            >
              {t.solanaAddress.slice(0, 6)}…{t.solanaAddress.slice(-6)}
            </p>
          )}
        </div>
      </div>
    </div>
  );
}

function MarketStats({ t }: { t: TokenDetail }) {
  return (
    <Card className="flex flex-col">
      <CardHeader eyebrow="Market" title="Stats" />
      <dl className="divide-line mt-2 divide-y">
        <Row label="Market cap">{usd(t.marketCap)}</Row>
        {t.fdv !== null && <Row label="Fully diluted">{usd(t.fdv)}</Row>}
        <Row label="Volume, 24h">{usd(t.volume)}</Row>
        {t.circulating !== null && (
          <Row label="Circulating">{compact(t.circulating)}</Row>
        )}
        {t.maxSupply !== null && (
          <Row label="Max supply">{compact(t.maxSupply)}</Row>
        )}
        <Row label="All-time high">
          {price(t.ath)}
          {t.athDate && (
            <span className="text-ink-muted ml-2 text-xs">
              {shortDate(Date.parse(t.athDate))}
            </span>
          )}
        </Row>
        <Row label="From ATH">
          <Change value={t.fromAth} />
        </Row>
      </dl>
    </Card>
  );
}

function Performance({ t }: { t: TokenDetail }) {
  const rows = [...t.changes, { label: "From ATH", value: t.fromAth }];
  const max = Math.max(...rows.map((r) => Math.abs(r.value)), 1);
  const year =
    t.changes.find((c) => c.label === "1y") ?? t.changes[t.changes.length - 1];
  return (
    <Card className="flex flex-col gap-5">
      <CardHeader eyebrow="Returns" title="Performance" />
      <div>
        <p
          className={`font-mono text-3xl font-semibold tracking-tight ${year.value >= 0 ? "text-alive" : "text-dead"}`}
        >
          {signedPct(year.value)}
        </p>
        <p className="text-ink-muted text-sm">
          over the last {year.label === "1y" ? "year" : year.label}
        </p>
      </div>
      <ul className="flex flex-col gap-3">
        {rows.map((r, i) => {
          const width = `${(Math.abs(r.value) / max) * 50}%`;
          const up = r.value >= 0;
          return (
            <li
              key={r.label}
              className={`grid grid-cols-[4.5rem_minmax(0,1fr)_4.5rem] items-center gap-3 ${i === rows.length - 1 ? "border-line border-t pt-3" : ""}`}
            >
              <span className="text-ink-muted text-sm">{r.label}</span>
              <span className="bg-surface-pill relative h-2">
                <span className="bg-line-strong absolute inset-y-0 left-1/2 w-px" />
                <span
                  className={`absolute inset-y-0 ${up ? "bg-alive left-1/2" : "bg-dead right-1/2"}`}
                  style={{ width }}
                />
              </span>
              <span className="text-right font-mono text-sm">
                <Change value={r.value} />
              </span>
            </li>
          );
        })}
      </ul>
    </Card>
  );
}

function Crowd({ t }: { t: TokenDetail }) {
  const bull = t.bullish;
  const mood =
    bull === null
      ? "No votes yet"
      : bull >= 60
        ? "Mostly bullish"
        : bull <= 40
          ? "Mostly bearish"
          : "Split down the middle";
  return (
    <Card className="flex flex-col gap-5">
      <CardHeader eyebrow="Community" title="Sentiment" />
      <div>
        <p
          className={`font-mono text-3xl font-semibold tracking-tight ${bull === null ? "" : bull >= 50 ? "text-alive" : "text-dead"}`}
        >
          {mood}
        </p>
        <p className="text-ink-muted text-sm">
          CoinGecko users&apos; vote today
        </p>
      </div>
      {bull !== null && (
        <div>
          <div className="flex h-2 gap-0.5">
            <span className="bg-alive h-full" style={{ width: `${bull}%` }} />
            <span className="bg-dead h-full flex-1" />
          </div>
          <div className="mt-2 flex justify-between font-mono text-sm">
            <Trend up>{bull.toFixed(0)}% bullish</Trend>
            <Trend up={false}>{(100 - bull).toFixed(0)}% bearish</Trend>
          </div>
        </div>
      )}
      <dl className="divide-line border-line mt-auto divide-y border-t">
        <Row label="On watchlists">{compact(t.watchers)}</Row>
        <Row label="Market cap rank">{t.rank ? `#${t.rank}` : "Unranked"}</Row>
      </dl>
    </Card>
  );
}

function About({ t }: { t: TokenDetail }) {
  const links = [
    t.website && { href: t.website, label: "Website" },
    t.twitter && { href: `https://x.com/${t.twitter}`, label: `@${t.twitter}` },
    t.explorer && { href: t.explorer, label: "Explorer" },
  ].filter(Boolean) as { href: string; label: string }[];
  return (
    <Card className="flex flex-col gap-4">
      <CardHeader eyebrow="Project" title={`About ${t.name}`} />
      {t.about && (
        <p className="text-ink-secondary text-sm leading-relaxed">{t.about}</p>
      )}
      {t.categories.length > 0 && (
        <div className="flex flex-wrap gap-1.5">
          {t.categories.slice(0, 5).map((c) => (
            <span
              key={c}
              className="bg-surface-pill text-ink-secondary px-2 py-0.5 text-xs"
            >
              {c}
            </span>
          ))}
        </div>
      )}
      {links.length > 0 && (
        <div className="mt-auto flex flex-wrap gap-4 text-sm">
          {links.map((l) => (
            <a
              key={l.href}
              href={l.href}
              target="_blank"
              rel="noreferrer"
              className="text-ink-secondary hover:text-accent inline-flex items-center gap-1 transition-colors"
            >
              {l.label}
              <ArrowUpRight size={14} />
            </a>
          ))}
        </div>
      )}
    </Card>
  );
}

async function Pools({ address }: { address: string }) {
  let pools;
  try {
    pools = await getTokenPools(address);
  } catch {
    return null;
  }
  if (!pools.length) return null;
  return (
    <Card className="flex flex-col gap-3 xl:col-span-2">
      <CardHeader eyebrow="On Solana" title="Where it trades" />
      <div className="overflow-x-auto">
        <table className="w-full text-sm">
          <thead className="text-ink-muted text-left text-xs">
            <tr className="border-line border-b">
              <th className="py-2 pr-3 font-normal">Pool</th>
              <th className="hidden py-2 pr-3 font-normal sm:table-cell">
                DEX
              </th>
              <th className="py-2 pr-3 text-right font-normal">Liquidity</th>
              <th className="hidden py-2 pr-3 text-right font-normal sm:table-cell">
                Volume, 24h
              </th>
              <th className="py-2 text-right font-normal">24h</th>
            </tr>
          </thead>
          <tbody className="divide-line divide-y">
            {pools.map((p) => (
              <tr
                key={p.id}
                className="hover:bg-surface-pill transition-colors"
              >
                <td className="max-w-40 truncate py-2.5 pr-3 font-medium sm:max-w-none sm:whitespace-nowrap">
                  {p.name}
                </td>
                <td className="text-ink-secondary hidden py-2.5 pr-3 whitespace-nowrap sm:table-cell">
                  {p.dex}
                </td>
                <td className="py-2.5 pr-3 text-right font-mono">
                  {usd(p.liquidity)}
                </td>
                <td className="hidden py-2.5 pr-3 text-right font-mono sm:table-cell">
                  {usd(p.volume)}
                </td>
                <td className="py-2.5 text-right font-mono">
                  <Change value={p.change24h} />
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </Card>
  );
}

// "Xm ago" needs a clock reading taken with the fetch, outside the component body.
async function newsAsOfNow(id: string) {
  const items = await getCoinNews(id, 10);
  return { items, now: Date.now() };
}

async function News({ id, name }: { id: string; name: string }) {
  let news;
  try {
    news = await newsAsOfNow(id);
  } catch {
    return null;
  }
  return <NewsCard title={`${name} news`} items={news.items} now={news.now} />;
}

async function Token({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  if (!/^[a-z0-9-]+$/.test(id)) notFound();
  await connection();
  let t, chart;
  try {
    [t, chart] = await Promise.all([getToken(id), getCoinPrice(id)]);
  } catch (e) {
    if (e instanceof Error && e.message.includes(" 404 ")) notFound();
    return <Unavailable error={e} />;
  }
  return (
    <>
      <Header t={t} />
      <div className="grid grid-cols-1 tiles xl:grid-cols-3">
        <PriceCard data={chart} className="xl:col-span-2" />
        <MarketStats t={t} />
      </div>
      <div className="grid grid-cols-1 tiles md:grid-cols-2 xl:grid-cols-3">
        <Performance t={t} />
        <Crowd t={t} />
        <About t={t} />
      </div>
      <div className="grid grid-cols-1 tiles xl:grid-cols-3">
        {t.solanaAddress && (
          <Suspense fallback={<Pending label="Loading Solana pools…" />}>
            <Reveal>
              <Pools address={t.solanaAddress} />
            </Reveal>
          </Suspense>
        )}
        <Suspense fallback={<Pending label="Loading headlines…" />}>
          <Reveal>
            <News id={t.id} name={t.name} />
          </Reveal>
        </Suspense>
      </div>
      <p className="text-ink-muted text-xs">
        Source: <CoinGeckoLink /> <code>/coins/{t.id}</code>,{" "}
        <code>/coins/{t.id}/market_chart</code>, <code>/news</code>
        {t.solanaAddress && (
          <>
            {" "}
            and <code>/onchain/networks/solana/tokens/…/pools</code>
          </>
        )}
        .
      </p>
    </>
  );
}

export default function TokenPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  return (
    <Suspense fallback={<Pending label="Loading token…" />}>
      <Reveal>
        <Token params={params} />
      </Reveal>
    </Suspense>
  );
}
