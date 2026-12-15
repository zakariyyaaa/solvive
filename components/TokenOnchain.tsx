import type { ReactNode } from "react";
import { ArrowUpRight, Check, Minus, X } from "lucide-react";
import { Card, CardHeader } from "@/components/Card";
import { InfoTip } from "@/components/InfoTip";
import { Sparkline } from "@/components/charts/Sparkline";
import { compact, shortDate, signedPct, usd } from "@/lib/format";
import type { TokenDetail } from "@/lib/metrics/token";
import type { Holder, TokenOnchain } from "@/lib/metrics/tokenOnchain";

const pct1 = (n: number) => `${n < 10 ? n.toFixed(1) : n.toFixed(0)}%`;

export function Row({
  label,
  children,
}: {
  label: string;
  children: ReactNode;
}) {
  return (
    <div className="flex items-baseline justify-between gap-3 py-2">
      <dt className="text-ink-muted text-sm">{label}</dt>
      <dd className="text-right font-mono text-sm">{children}</dd>
    </div>
  );
}

export function Change({ value }: { value: number | null }) {
  if (value == null) return <span className="text-ink-muted">–</span>;
  return (
    <span className={value >= 0 ? "text-alive" : "text-dead"}>
      {signedPct(value)}
    </span>
  );
}

function Big({
  children,
  tone,
}: {
  children: ReactNode;
  tone?: "alive" | "dead";
}) {
  const colour =
    tone === "alive" ? "text-alive" : tone === "dead" ? "text-dead" : "";
  return (
    <p className={`font-mono text-3xl font-semibold tracking-tight ${colour}`}>
      {children}
    </p>
  );
}

function Holders({ o }: { o: TokenOnchain }) {
  const growth =
    o.holders != null && o.holdersWeekAgo
      ? ((o.holders - o.holdersWeekAgo) / o.holdersWeekAgo) * 100
      : null;
  const top10 = o.top10Pct ?? 0;
  const rest = Math.max(0, 100 - top10 - o.poolPct);
  const parts = [
    { label: "Top 10 wallets", value: top10, className: "bg-accent" },
    { label: "In liquidity pool", value: o.poolPct, className: "bg-series-2" },
    { label: "Everyone else", value: rest, className: "bg-alive" },
  ];
  return (
    <Card className="flex flex-col gap-5">
      <CardHeader eyebrow="Holders" title="Who holds it">
        <InfoTip>
          Holder count over the last 7 days, and how the supply splits. Supply
          in liquidity pool sits in the DEX pools&apos; own vaults, so it is
          kept out of the top 10 rather than passing for a whale.
        </InfoTip>
      </CardHeader>
      <div className="flex items-end justify-between gap-4">
        <div>
          <Big>{o.holders == null ? "–" : compact(o.holders)}</Big>
          <p className="text-ink-muted text-sm">
            wallets, <Change value={growth} /> in 7D
          </p>
        </div>
        {o.holdersSeries.length > 1 && (
          <Sparkline
            values={o.holdersSeries}
            colour={growth != null && growth < 0 ? "dead" : "alive"}
            className="h-12 w-32"
            marker={growth != null && growth < 0 ? "dead" : "alive"}
          />
        )}
      </div>
      {o.top10Pct != null && (
        <div className="flex flex-col gap-3">
          <div className="flex h-2 gap-0.5">
            {parts.map((p) =>
              p.value > 0 ? (
                <span
                  key={p.label}
                  className={`h-full ${p.className}`}
                  style={{ width: `${p.value}%` }}
                />
              ) : null,
            )}
          </div>
          <dl className="divide-line divide-y">
            {parts.map((p) => (
              <div
                key={p.label}
                className="flex items-center justify-between gap-3 py-2"
              >
                <dt className="text-ink-muted flex items-center gap-2 text-sm">
                  <span className={`size-2 ${p.className}`} aria-hidden />
                  {p.label}
                </dt>
                <dd className="font-mono text-sm">{pct1(p.value)}</dd>
              </div>
            ))}
            {o.devPct != null && <Row label="Dev wallet">{pct1(o.devPct)}</Row>}
          </dl>
        </div>
      )}
    </Card>
  );
}

// Bars are scaled to the largest wallet, so a pool vault doesn't flatten the rest.
function barHeight(h: Holder, scale: number) {
  return `${Math.max(3, Math.min(100, (h.pct / scale) * 100))}%`;
}

function HolderMap({ o }: { o: TokenOnchain }) {
  const shown = o.top.filter((h) => h.pct > 0);
  const wallets = shown.filter((h) => !h.pool);
  const scale = Math.max(...wallets.map((h) => h.pct), 0.01);
  const largest = wallets[0]?.pct ?? null;
  const top20 = wallets.reduce((s, h) => s + h.pct, 0);
  const flagged = o.twins.count > 0;
  return (
    <Card className="flex flex-col gap-5">
      <CardHeader eyebrow="Holder map" title="Top 20 bags">
        <InfoTip>
          The 20 largest holders, biggest first. A healthy token steps down
          unevenly. A flat run of four or more bags within 3% of each other
          usually means one buyer split a snipe across fresh wallets, and can
          dump it all at once. Pool vaults are outlined and left out of the
          totals.
        </InfoTip>
      </CardHeader>
      <div>
        <Big tone={flagged ? "dead" : "alive"}>
          {flagged ? `${o.twins.count} look-alikes` : "Looks clean"}
        </Big>
        <p className="text-ink-muted text-sm">
          {flagged
            ? `same-size bags holding ${pct1(o.twins.pct)} of supply`
            : "no flat run of same-size bags"}
        </p>
      </div>
      {shown.length > 0 && (
        <div className="flex flex-1 flex-col gap-1.5">
          <ul className="flex h-32 items-end gap-1">
            {shown.map((h) => (
              <li
                key={h.address}
                title={`#${h.rank} ${h.address.slice(0, 4)}…${h.address.slice(-4)}: ${pct1(h.pct)}${h.pool ? " (pool)" : h.twin ? " (look-alike)" : ""}`}
                className={`min-w-0 flex-1 ${h.pool ? "border-line-strong border border-b-0" : h.twin ? "bg-dead" : "bg-accent"}`}
                style={{ height: barHeight(h, scale) }}
              />
            ))}
          </ul>
          <div className="text-ink-muted flex justify-between font-mono text-xs">
            <span>#1</span>
            <span>#{shown[shown.length - 1].rank}</span>
          </div>
        </div>
      )}
      <dl className="divide-line border-line mt-auto divide-y border-t">
        <Row label="Largest wallet">
          {largest == null ? "–" : pct1(largest)}
        </Row>
        <Row label="Top 20 wallets">{pct1(top20)}</Row>
        <Row label="Look-alike wallets">
          <span className={flagged ? "text-dead" : "text-alive"}>
            {o.twins.count}
          </span>
        </Row>
      </dl>
    </Card>
  );
}

function Check3({ value, good }: { value: boolean | null; good: boolean }) {
  if (value == null)
    return <Minus size={14} className="text-ink-muted" aria-label="Unknown" />;
  return value === good ? (
    <Check size={14} className="text-alive" aria-label="Yes" />
  ) : (
    <X size={14} className="text-dead" aria-label="No" />
  );
}

function Safety({ o }: { o: TokenOnchain }) {
  const score = o.score;
  return (
    <Card className="flex flex-col gap-5">
      <CardHeader eyebrow="GeckoTerminal" title="Trust score">
        <InfoTip>
          GeckoTerminal&apos;s 0 to 100 score from pool depth, trading, token
          age, project info and holder spread, plus the on-chain checks a rug
          usually fails.
        </InfoTip>
      </CardHeader>
      <div>
        <Big tone={score == null ? undefined : score >= 50 ? "alive" : "dead"}>
          {score == null ? "–" : score.toFixed(0)}
          <span className="text-ink-muted text-base">/100</span>
        </Big>
        <p className="text-ink-muted text-sm">
          {o.verified ? "Verified on GeckoTerminal" : "Not verified"}
        </p>
      </div>
      {o.scoreParts.length > 0 && (
        <ul className="flex flex-col gap-2.5">
          {o.scoreParts.map((p) => (
            <li
              key={p.label}
              className="grid grid-cols-[6rem_minmax(0,1fr)_2.5rem] items-center gap-3"
            >
              <span className="text-ink-muted text-sm">{p.label}</span>
              <span className="bg-surface-pill h-1.5">
                <span
                  className="bg-accent block h-full"
                  style={{ width: `${Math.min(100, p.value)}%` }}
                />
              </span>
              <span className="text-right font-mono text-sm">
                {p.value.toFixed(0)}
              </span>
            </li>
          ))}
        </ul>
      )}
      <dl className="divide-line border-line mt-auto divide-y border-t">
        <Row label="Mint revoked">
          <Check3 value={o.mintRevoked} good />
        </Row>
        <Row label="Freeze revoked">
          <Check3 value={o.freezeRevoked} good />
        </Row>
        <Row label="Honeypot">
          <Check3 value={o.honeypot} good={false} />
        </Row>
      </dl>
    </Card>
  );
}

export function Performance({
  rows,
  fromAth,
}: {
  rows: { label: string; value: number | null }[];
  fromAth: number;
}) {
  const all = [...rows, { label: "From ATH", value: fromAth }];
  const max = Math.max(...all.map((r) => Math.abs(r.value ?? 0)), 1);
  const day = rows.find((r) => r.label === "24h");
  return (
    <Card className="flex flex-col gap-5">
      <CardHeader eyebrow="Returns" title="Performance" />
      <div>
        <Big
          tone={
            day?.value == null ? undefined : day.value >= 0 ? "alive" : "dead"
          }
        >
          {day?.value == null ? "–" : signedPct(day.value)}
        </Big>
        <p className="text-ink-muted text-sm">over the last 24 hours</p>
      </div>
      <ul className="flex flex-col gap-3">
        {all.map((r, i) => {
          const width = `${(Math.abs(r.value ?? 0) / max) * 50}%`;
          const up = (r.value ?? 0) >= 0;
          return (
            <li
              key={r.label}
              className={`grid grid-cols-[4.5rem_minmax(0,1fr)_4.5rem] items-center gap-3 ${i === all.length - 1 ? "border-line border-t pt-3" : ""}`}
            >
              <span className="text-ink-muted text-sm">{r.label}</span>
              <span className="bg-surface-pill relative h-2">
                <span className="bg-line-strong absolute inset-y-0 left-1/2 w-px" />
                {r.value != null && (
                  <span
                    className={`absolute inset-y-0 ${up ? "bg-alive left-1/2" : "bg-dead right-1/2"}`}
                    style={{ width }}
                  />
                )}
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

function Activity({ o }: { o: TokenOnchain }) {
  const day = o.flows.find((f) => f.window === "24h");
  const share = (f: { buys: number; sells: number }) =>
    f.buys + f.sells ? (f.buys / (f.buys + f.sells)) * 100 : null;
  const dayShare = day ? share(day) : null;
  return (
    <Card className="flex flex-col gap-5">
      <CardHeader eyebrow="Trading" title="Buyers vs sellers">
        <InfoTip>
          Swaps across every pool of this token, from CoinGecko&apos;s on-chain
          pool data. Buy share is buys over all swaps in the window.
        </InfoTip>
      </CardHeader>
      <div>
        <Big
          tone={
            dayShare == null ? undefined : dayShare >= 50 ? "alive" : "dead"
          }
        >
          {dayShare == null ? "–" : `${dayShare.toFixed(0)}% buys`}
        </Big>
        <p className="text-ink-muted text-sm">
          {day
            ? `${compact(day.buys + day.sells)} swaps in 24h`
            : "No swaps yet"}
        </p>
      </div>
      <ul className="flex flex-col gap-3">
        {o.flows.map((f) => {
          const s = share(f);
          return (
            <li
              key={f.window}
              className="grid grid-cols-[3rem_minmax(0,1fr)_3.5rem] items-center gap-3"
            >
              <span className="text-ink-muted text-sm">{f.window}</span>
              <span className="flex h-2 gap-0.5">
                {s == null ? (
                  <span className="bg-surface-pill h-full flex-1" />
                ) : (
                  <>
                    <span
                      className="bg-alive h-full"
                      style={{ width: `${s}%` }}
                    />
                    <span className="bg-dead h-full flex-1" />
                  </>
                )}
              </span>
              <span className="text-right font-mono text-sm">
                {s == null ? "–" : `${s.toFixed(0)}%`}
              </span>
            </li>
          );
        })}
      </ul>
      {day && (
        <dl className="divide-line border-line mt-auto divide-y border-t">
          <Row label="Buyers, 24h">{compact(day.buyers)}</Row>
          <Row label="Sellers, 24h">{compact(day.sellers)}</Row>
          <Row label="Liquidity">{usd(o.liquidity)}</Row>
        </dl>
      )}
    </Card>
  );
}

export function About({
  t,
  links,
  firstPoolAt,
}: {
  t: TokenDetail;
  links: { href: string; label: string }[];
  firstPoolAt?: string | null;
}) {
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
      <dl className="divide-line border-line mt-auto divide-y border-t">
        {firstPoolAt && (
          <Row label="First pool">{shortDate(Date.parse(firstPoolAt))}</Row>
        )}
        <Row label="On watchlists">{compact(t.watchers)}</Row>
        {t.bullish != null && (
          <Row label="CoinGecko votes">{t.bullish.toFixed(0)}% bullish</Row>
        )}
      </dl>
      {links.length > 0 && (
        <div className="flex flex-wrap gap-x-4 gap-y-2 text-sm">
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

function TopHolders({ o }: { o: TokenOnchain }) {
  const rows = o.top.filter((h) => h.pct > 0).slice(0, 10);
  if (!rows.length) return null;
  return (
    <Card className="flex flex-col gap-3">
      <CardHeader eyebrow="On Solana" title="Top holders" />
      <table className="w-full text-sm">
        <thead className="text-ink-muted text-left text-xs">
          <tr className="border-line border-b">
            <th className="py-2 pr-3 font-normal">#</th>
            <th className="py-2 pr-3 font-normal">Wallet</th>
            <th className="py-2 text-right font-normal">Share</th>
          </tr>
        </thead>
        <tbody className="divide-line divide-y">
          {rows.map((h) => (
            <tr key={h.address}>
              <td className="text-ink-muted py-2 pr-3 font-mono">{h.rank}</td>
              <td className="py-2 pr-3">
                <a
                  href={`https://solscan.io/account/${h.address}`}
                  target="_blank"
                  rel="noreferrer"
                  className="hover:text-accent font-mono transition-colors"
                >
                  {h.address.slice(0, 4)}…{h.address.slice(-4)}
                </a>
                {(h.pool || h.twin || h.label) && (
                  <span
                    className={`ml-2 px-1.5 text-xs ${h.twin ? "bg-dead-soft text-dead" : "bg-surface-pill text-ink-secondary"}`}
                  >
                    {h.pool ? "Pool" : h.twin ? "Look-alike" : h.label}
                  </span>
                )}
              </td>
              <td className="py-2 text-right font-mono">{pct1(h.pct)}</td>
            </tr>
          ))}
        </tbody>
      </table>
    </Card>
  );
}

function Pools({ o }: { o: TokenOnchain }) {
  if (!o.pools.length) return null;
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
            {o.pools.map((p) => (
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

// CoinGecko's own links first, then what GeckoTerminal adds (Telegram, Discord).
function mergeLinks(t: TokenDetail, extra: { href: string; label: string }[]) {
  const own = [
    t.website && { href: t.website, label: "Website" },
    t.twitter && { href: `https://x.com/${t.twitter}`, label: `@${t.twitter}` },
  ].filter(Boolean) as { href: string; label: string }[];
  const seen = new Set(own.map((l) => l.label.toLowerCase()));
  return [...own, ...extra.filter((l) => !seen.has(l.label.toLowerCase()))];
}

export function OnchainSections({ t, o }: { t: TokenDetail; o: TokenOnchain }) {
  const longer = t.changes.filter((c) => c.label !== "24h" && c.value != null);
  const day = t.changes.find((c) => c.label === "24h");
  const rows = o.moves.length
    ? [
        ...o.moves.map((m) =>
          m.label === "24h" && day?.value != null ? day : m,
        ),
        ...longer,
      ]
    : t.changes;
  return (
    <>
      <div className="grid grid-cols-1 tiles md:grid-cols-2 xl:grid-cols-3">
        <Holders o={o} />
        <HolderMap o={o} />
        <Safety o={o} />
      </div>
      <div className="grid grid-cols-1 tiles md:grid-cols-2 xl:grid-cols-3">
        <Performance rows={rows} fromAth={t.fromAth} />
        <Activity o={o} />
        <About
          t={t}
          links={mergeLinks(t, o.links)}
          firstPoolAt={o.firstPoolAt}
        />
      </div>
      <div className="grid grid-cols-1 tiles xl:grid-cols-3">
        <Pools o={o} />
        <TopHolders o={o} />
      </div>
    </>
  );
}
