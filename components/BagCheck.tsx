"use client";

import { useState } from "react";
import type { Wallet } from "@wallet-standard/base";
import { useSolanaWallets, type ConnectFeature } from "@/lib/wallets";
import type { Bag } from "@/lib/bag";
import type { SurvivalReport } from "@/lib/report";
import { COHORT_DAYS } from "@/lib/launchpads";
import { age, pct, signedUsd, usd } from "@/lib/format";
import { Card, Eyebrow } from "./Card";
import { InfoTip } from "./InfoTip";
import { PnlCalendar } from "./PnlCalendar";

const tone = (n: number) =>
  n > 0 ? "text-alive" : n < 0 ? "text-dead" : "text-ink-secondary";

function WalletStats({ wallet }: { wallet: NonNullable<Bag["wallet"]> }) {
  const stats = [
    { label: "Value", value: usd(wallet.valueUsd), tone: "text-ink" },
    {
      label: "Realized PnL",
      value: signedUsd(wallet.realizedUsd),
      tone: tone(wallet.realizedUsd),
    },
    {
      label: "Unrealized PnL",
      value: signedUsd(wallet.unrealizedUsd),
      tone: tone(wallet.unrealizedUsd),
    },
  ];
  return (
    <div className="flex flex-col gap-2">
      <div className="text-ink-muted flex items-center gap-1.5 font-mono text-xs tracking-wider uppercase">
        Wallet · all-time
        <InfoTip>
          From CoinGecko&apos;s wallet API: value of every Solana token held,
          and PnL across {wallet.tokensTraded} tokens traded.
        </InfoTip>
      </div>
      <div className="grid grid-cols-3 gap-2">
        {stats.map((s) => (
          <div
            key={s.label}
            className="bg-surface-sunken border-line-strong border px-4 py-3"
          >
            <p className="text-ink-muted text-xs">{s.label}</p>
            <p className={`mt-1 font-mono text-lg font-semibold ${s.tone}`}>
              {s.value}
            </p>
          </div>
        ))}
      </div>
    </div>
  );
}

// The odds a token of this age and launchpad had of reaching the next cohort.
function oddsFor(
  report: SurvivalReport,
  dex: string,
  createdAt: string | null,
  now: number,
) {
  const lp = report.launchpads.find((l) => l.dex === dex);
  if (!lp || !createdAt) return null;
  const days = (now - Date.parse(createdAt)) / 86_400_000;
  const cohort =
    [...lp.cohorts].reverse().find((c) => c.days <= days) ?? lp.cohorts[0];
  return cohort && cohort.sampled ? cohort : null;
}

export function BagCheck({
  report,
  owner = "",
  initial = null,
}: {
  report: SurvivalReport;
  owner?: string;
  initial?: Bag | null;
}) {
  const wallets = useSolanaWallets();
  const [address, setAddress] = useState(owner);
  const [bag, setBag] = useState<Bag | null>(initial);
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);
  const [now] = useState(() => Date.now());

  async function check(owner: string) {
    setLoading(true);
    setError(null);
    setBag(null);
    try {
      const res = await fetch(`/api/bag?owner=${encodeURIComponent(owner)}`);
      const json = await res.json();
      if (!res.ok) throw new Error(json.error ?? "Lookup failed.");
      setBag(json);
    } catch (e) {
      setError(e instanceof Error ? e.message : "Lookup failed.");
    } finally {
      setLoading(false);
    }
  }

  async function connect(wallet: Wallet) {
    setError(null);
    try {
      const { accounts } = await (
        wallet.features["standard:connect"] as ConnectFeature
      ).connect();
      const owner = accounts[0]?.address;
      if (!owner) throw new Error("The wallet shared no account.");
      setAddress(owner);
      await check(owner);
    } catch (e) {
      setError(e instanceof Error ? e.message : "Couldn't connect.");
    }
  }

  const alive = bag?.launchpadTokens.filter((t) => t.alive).length ?? 0;

  return (
    <Card id="bag" className="flex flex-col gap-5">
      {!bag && (
        <div>
          <Eyebrow>Connect or paste</Eyebrow>
          <p className="text-ink-secondary mt-1 text-sm">
            Connect a wallet or paste an address.
          </p>
        </div>
      )}

      <div className="flex flex-col gap-3 md:flex-row">
        {/* Once a wallet is shown, only the address field stays, to check another. */}
        {!bag &&
          wallets.map((w) => (
            <button
              key={w.name}
              onClick={() => connect(w)}
              className="bg-accent text-ink-inverse hover:bg-accent-hover flex items-center justify-center gap-2 px-5 py-2.5 text-sm font-medium"
            >
              {/* eslint-disable-next-line @next/next/no-img-element -- wallet icons are data URIs */}
              <img src={w.icon} alt="" className="size-5 rounded" />
              Connect {w.name}
            </button>
          ))}
        <form
          className="bg-surface-pill flex flex-1 items-center gap-2 p-1 pl-4"
          onSubmit={(e) => {
            e.preventDefault();
            if (address.trim()) check(address.trim());
          }}
        >
          <input
            value={address}
            onChange={(e) => setAddress(e.target.value)}
            placeholder="Solana wallet address"
            aria-label="Solana wallet address"
            className="placeholder:text-ink-muted min-w-0 flex-1 bg-transparent text-sm outline-none"
          />
          <button
            type="submit"
            disabled={loading || !address.trim()}
            className="bg-surface text-ink shadow-pill disabled:text-ink-muted px-4 py-1.5 text-sm font-medium"
          >
            {loading ? "Checking…" : "Check"}
          </button>
        </form>
      </div>

      {error && (
        <p className="bg-dead-soft text-dead rounded-2xl px-4 py-3 text-sm">
          {error}
        </p>
      )}

      {bag && (
        <div className="flex flex-col gap-3">
          {bag.wallet && <WalletStats wallet={bag.wallet} />}
          {bag.wallet && <PnlCalendar owner={bag.owner} />}
          <p className="text-ink-secondary text-sm">
            {bag.launchpadTokens.length
              ? `${alive} of ${bag.launchpadTokens.length} launchpad tokens in this wallet are alive.`
              : "No launchpad tokens in this wallet."}{" "}
            <span className="text-ink-muted">
              Checked {bag.checked} of {bag.mintsHeld} tokens held.
            </span>
          </p>
          <ul className="grid grid-cols-1 gap-2 md:grid-cols-2">
            {bag.launchpadTokens.map((t) => {
              const odds = oddsFor(report, t.launchpad, t.createdAt, now);
              const next = odds && COHORT_DAYS.find((d) => d > odds.days);
              const nextCohort =
                next &&
                report.launchpads
                  .find((l) => l.dex === t.launchpad)
                  ?.cohorts.find((c) => c.days === next);
              return (
                <li
                  key={t.address}
                  className="bg-surface-sunken flex items-center gap-3 rounded-2xl px-4 py-3"
                >
                  <span
                    className={`px-2.5 py-1 text-xs font-semibold ${t.alive ? "bg-alive-soft text-alive" : "bg-dead-soft text-dead"}`}
                  >
                    {t.alive ? "Alive" : "Dead"}
                  </span>
                  <div className="min-w-0 flex-1">
                    <a
                      href={`https://www.geckoterminal.com/solana/tokens/${t.address}`}
                      target="_blank"
                      rel="noreferrer"
                      className="block truncate text-sm font-medium hover:underline"
                    >
                      {t.symbol}
                    </a>
                    <p className="text-ink-muted truncate text-xs">
                      {t.launchpadName} · {age(t.createdAt, now)} old
                      {t.graduated ? " · graduated" : ""}
                      {nextCohort && nextCohort.sampled
                        ? ` · ${pct(nextCohort.aliveRate)} of its peers reach day ${nextCohort.days}`
                        : ""}
                    </p>
                  </div>
                  {t.valueUsd != null || t.pnlUsd != null ? (
                    <div className="text-right font-mono text-sm">
                      <p className="font-medium">
                        {t.valueUsd != null ? usd(t.valueUsd) : "—"}
                      </p>
                      {t.pnlUsd != null && (
                        <p className={`text-xs ${tone(t.pnlUsd)}`}>
                          {signedUsd(t.pnlUsd)} PnL
                        </p>
                      )}
                    </div>
                  ) : (
                    <div className="text-right text-sm">
                      <p className="font-medium">{usd(t.liquidityUsd)}</p>
                      <p className="text-ink-muted text-xs">liquidity</p>
                    </div>
                  )}
                </li>
              );
            })}
          </ul>
        </div>
      )}
    </Card>
  );
}
