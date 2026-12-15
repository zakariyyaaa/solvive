import { Suspense } from "react";
import { ArrowUpRight } from "lucide-react";
import { CopyAddress } from "@/components/CopyAddress";
import { ALIVE_RULE } from "@/lib/launchpads";
import { isAlive } from "@/lib/survival";
import { connection } from "next/server";
import { notFound, redirect } from "next/navigation";
import type { Metadata } from "next";
import { Pending, Unavailable } from "@/components/PageHeader";
import { Card, CardHeader } from "@/components/Card";
import { PriceCard } from "@/components/PriceCard";
import { NewsCard } from "@/components/NewsCard";
import {
  coinIdForMint,
  getToken,
  getTokenByMint,
  isMint,
  type TokenDetail,
} from "@/lib/metrics/token";
import { getPoolCandles, getTokenOnchain } from "@/lib/metrics/tokenOnchain";
import { getCoinPrice, type CoinPrice } from "@/lib/metrics/coinPrice";
import { getCoinNews } from "@/lib/metrics/news";
import { compact, shortDate, usd } from "@/lib/format";
import {
  About,
  Change,
  OnchainSections,
  Performance,
  Row,
} from "@/components/TokenOnchain";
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

// Pool candles give the short intervals CoinGecko's coin charts lack; a pool
// quotes price, so a cap chart scales it by the token's supply.
function withCandles(
  chart: CoinPrice,
  candles: { label: string; points: [number, number][] }[],
): CoinPrice {
  const supply =
    chart.metric === "cap" && chart.marketCap
      ? chart.marketCap / chart.price
      : 1;
  return {
    ...chart,
    ranges: candles.map((c) => c.label),
    history: Object.fromEntries(
      candles.map((c) => [
        c.label,
        c.points.map(([t, v]) => [t, v * supply] as [number, number]),
      ]),
    ),
  };
}

function tradeLinks(t: TokenDetail) {
  const mint = t.solanaAddress;
  return [
    mint && {
      href: `https://dexscreener.com/solana/${mint}`,
      label: "DEX Screener",
    },
    mint?.endsWith("pump") && {
      href: `https://pump.fun/coin/${mint}`,
      label: "pump.fun",
    },
    t.listed && {
      href: `https://www.coingecko.com/en/coins/${t.id}`,
      label: "CoinGecko",
    },
  ].filter(Boolean) as { href: string; label: string }[];
}

function Status({ alive }: { alive: boolean }) {
  return (
    <span
      className={`inline-flex items-center gap-1.5 px-2 text-xs font-semibold tracking-wider uppercase leading-6 ${alive ? "bg-alive-soft text-alive" : "bg-dead-soft text-dead"}`}
      title={`Survival rule: at least ${usd(ALIVE_RULE.minLiquidityUsd)} liquidity and ${usd(ALIVE_RULE.minVolume24hUsd)} volume in 24h`}
    >
      <span
        className={`size-1.5 rounded-full ${alive ? "bg-alive" : "bg-dead"}`}
        aria-hidden
      />
      {alive ? "Alive" : "Dead"}
    </span>
  );
}

function Header({ t, alive }: { t: TokenDetail; alive: boolean | null }) {
  return (
    <div className="flex flex-wrap items-center justify-between gap-4 pt-2 pb-5">
      <div className="flex items-center gap-5">
        {t.image ? (
          // eslint-disable-next-line @next/next/no-img-element
          <img
            src={t.image}
            alt=""
            className="border-accent size-20 border-2 object-cover"
          />
        ) : (
          <span className="border-accent bg-surface-pill text-accent flex size-20 items-center justify-center border-2 font-mono text-3xl font-semibold">
            {t.symbol.slice(0, 1)}
          </span>
        )}
        <div className="flex flex-col gap-2.5">
          <div className="flex flex-wrap items-baseline gap-x-3 gap-y-1">
            <h1 className="text-4xl font-semibold tracking-tight sm:text-5xl">
              {t.name}
            </h1>
            {t.symbol.toLowerCase() !== t.name.toLowerCase() && (
              <span className="text-ink-muted font-mono text-lg">
                {t.symbol}
              </span>
            )}
          </div>
          <div className="flex flex-wrap items-center gap-2">
            {alive != null && <Status alive={alive} />}
            {t.solanaAddress && (
              <span className="bg-accent text-ink-inverse px-2 text-xs font-semibold leading-6">
                Solana
              </span>
            )}
            {t.rank && (
              <span className="bg-surface-pill text-ink-secondary px-2 font-mono text-xs leading-6">
                Rank #{t.rank}
              </span>
            )}
            {t.solanaAddress && <CopyAddress address={t.solanaAddress} />}
          </div>
        </div>
      </div>
      <nav className="flex flex-wrap gap-2" aria-label="Open elsewhere">
        {tradeLinks(t).map((l) => (
          <a
            key={l.href}
            href={l.href}
            target="_blank"
            rel="noreferrer"
            className="bg-surface border-line text-ink-secondary hover:text-accent hover:border-accent inline-flex items-center gap-1 border px-2.5 py-1.5 text-sm transition-colors"
          >
            {l.label}
            <ArrowUpRight size={14} />
          </a>
        ))}
      </nav>
    </div>
  );
}

function MarketStats({ t }: { t: TokenDetail }) {
  return (
    <Card className="flex flex-col">
      <CardHeader eyebrow="Market" title="Stats" />
      <dl className="divide-line mt-2 divide-y">
        <Row label="Price">{price(t.price)}</Row>
        {t.fdv !== null && <Row label="Fully diluted">{usd(t.fdv)}</Row>}
        <Row label="Volume, 24h">{usd(t.volume)}</Row>
        {t.circulating !== null && (
          <Row label="Circulating">{compact(t.circulating)}</Row>
        )}
        {t.maxSupply !== null && (
          <Row label="Max supply">{compact(t.maxSupply)}</Row>
        )}
        {t.listed && (
          <>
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
          </>
        )}
      </dl>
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
  if (!news.items.length) return null;
  return <NewsCard title={`${name} news`} items={news.items} now={news.now} />;
}

async function Onchain({ t, address }: { t: TokenDetail; address: string }) {
  let o;
  try {
    o = await getTokenOnchain(address);
  } catch {
    return <OffchainSections t={t} />;
  }
  return <OnchainSections t={t} o={o} />;
}

function OffchainSections({ t }: { t: TokenDetail }) {
  const links = [
    t.website && { href: t.website, label: "Website" },
    t.twitter && { href: `https://x.com/${t.twitter}`, label: `@${t.twitter}` },
    t.explorer && { href: t.explorer, label: "Explorer" },
  ].filter(Boolean) as { href: string; label: string }[];
  return (
    <div className="grid grid-cols-1 tiles md:grid-cols-2">
      <Performance rows={t.changes} fromAth={t.fromAth} />
      <About t={t} links={links} />
    </div>
  );
}

async function loadListed(id: string) {
  const [t, base] = await Promise.all([getToken(id), getCoinPrice(id)]);
  let chart: CoinPrice | null = base;
  const onchain = t.solanaAddress
    ? await getTokenOnchain(t.solanaAddress).catch(() => null)
    : null;
  // Young tokens have no CoinGecko 24h change yet; their deepest pool has one.
  const day = onchain?.moves.find((m) => m.label === "24h");
  if (base.change24h == null && day) chart = { ...base, change24h: day.value };
  const candles = onchain?.deepestPool
    ? await getPoolCandles(onchain.deepestPool).catch(() => [])
    : [];
  if (candles.length) chart = withCandles(chart, candles);
  return { t, chart, onchain };
}

// A pump.fun token CoinGecko hasn't listed: everything comes from its pools.
async function loadMint(mint: string) {
  const [t, onchain] = await Promise.all([
    getTokenByMint(mint),
    getTokenOnchain(mint).catch(() => null),
  ]);
  const candles = onchain?.deepestPool
    ? await getPoolCandles(onchain.deepestPool).catch(() => [])
    : [];
  const chart: CoinPrice | null = candles.length
    ? withCandles(
        {
          name: t.name,
          symbol: t.symbol,
          image: t.image,
          price: t.price,
          marketCap: t.marketCap || null,
          metric: "cap",
          change24h:
            onchain?.moves.find((m) => m.label === "24h")?.value ?? null,
          ranges: [],
          history: {},
        },
        candles,
      )
    : null;
  return { t, chart, onchain };
}

async function Token({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const mint = isMint(id);
  if (!mint && !/^[a-z0-9-]+$/.test(id)) notFound();
  await connection();
  if (mint) {
    const coinId = await coinIdForMint(id);
    if (coinId) redirect(`/token/${coinId}`);
  }
  let loaded;
  try {
    loaded = mint ? await loadMint(id) : await loadListed(id);
  } catch (e) {
    if (e instanceof Error && e.message.includes(" 404 ")) notFound();
    return <Unavailable error={e} />;
  }
  const { t, chart, onchain } = loaded;
  return (
    <>
      <Header
        t={t}
        alive={
          onchain
            ? isAlive({
                liquidityUsd: onchain.liquidity,
                volume24hUsd: onchain.pools.reduce((s, p) => s + p.volume, 0),
              })
            : null
        }
      />
      <div className="grid grid-cols-1 tiles xl:grid-cols-3">
        {chart && <PriceCard data={chart} className="xl:col-span-2" />}
        <MarketStats t={t} />
      </div>
      {t.solanaAddress ? (
        <Suspense fallback={<Pending label="Reading holders and pools…" />}>
          <Reveal>
            <Onchain t={t} address={t.solanaAddress} />
          </Reveal>
        </Suspense>
      ) : (
        <OffchainSections t={t} />
      )}
      {t.listed && (
        <Suspense fallback={null}>
          <Reveal>
            <News id={t.id} name={t.name} />
          </Reveal>
        </Suspense>
      )}
      <p className="text-ink-muted text-xs">
        Source: <CoinGeckoLink />{" "}
        {t.listed && (
          <>
            <code>/coins/{t.id}</code>, <code>/coins/{t.id}/market_chart</code>,{" "}
            <code>/news</code>{" "}
          </>
        )}
        {t.solanaAddress && (
          <>
            {t.listed && "and "}
            <code>/onchain/networks/solana/tokens/…</code> <code>/pools</code>,{" "}
            <code>/info</code>, <code>/top_holders</code>,{" "}
            <code>/holders_chart</code>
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
