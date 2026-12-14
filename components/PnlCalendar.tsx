"use client";

import { useEffect, useState } from "react";
import type { PnlCalendar as Calendar } from "@/lib/calendar";
import { signedUsd } from "@/lib/format";
import { InfoTip } from "./InfoTip";

const WEEKDAYS = ["M", "T", "W", "T", "F", "S", "S"];
const DAY = 86_400_000;
const WINDOW = 30;

const iso = (t: number) => new Date(t).toISOString().slice(0, 10);
const label = (day: string) =>
  new Date(`${day}T00:00:00Z`).toLocaleDateString("en-US", {
    month: "short",
    day: "numeric",
    timeZone: "UTC",
  });

// Four steps of tint, so a day reads at a glance against the month's biggest.
function tint(pnl: number, max: number) {
  const r = max ? Math.abs(pnl) / max : 0;
  if (pnl > 0)
    return r > 0.66
      ? "bg-alive/45"
      : r > 0.33
        ? "bg-alive/30"
        : r > 0.05
          ? "bg-alive/20"
          : "bg-alive/10";
  if (pnl < 0)
    return r > 0.66
      ? "bg-dead/45"
      : r > 0.33
        ? "bg-dead/30"
        : r > 0.05
          ? "bg-dead/20"
          : "bg-dead/10";
  return "bg-surface-pill";
}

function useCalendar(owner: string) {
  const [state, setState] = useState<{
    owner: string;
    data?: Calendar;
    error?: string;
  } | null>(null);
  useEffect(() => {
    let live = true;
    fetch(`/api/bag/calendar?owner=${owner}`)
      .then(async (res) => {
        const json = await res.json();
        if (!res.ok) throw new Error(json.error ?? "Calendar failed.");
        if (live) setState({ owner, data: json });
      })
      .catch((e) => {
        if (live)
          setState({
            owner,
            error: e instanceof Error ? e.message : "Calendar failed.",
          });
      });
    return () => {
      live = false;
    };
  }, [owner]);
  return state?.owner === owner ? state : null;
}

export function PnlCalendar({ owner }: { owner: string }) {
  const state = useCalendar(owner);
  const [today] = useState(() => Date.UTC(...todayParts()));
  const start = today - (WINDOW - 1) * DAY;
  // Weeks start on Monday; pad back to the Monday on or before the window.
  const lead = (new Date(start).getUTCDay() + 6) % 7;
  const cells = Array.from({ length: lead + WINDOW }, (_, i) =>
    i < lead ? null : iso(start + (i - lead) * DAY),
  );

  const byDay = new Map(state?.data?.days.map((d) => [d.day, d]));
  const max = Math.max(
    0,
    ...(state?.data?.days ?? []).map((d) => Math.abs(d.pnlUsd)),
  );
  const total = state?.data?.totalUsd ?? 0;
  const green = state?.data?.days.filter((d) => d.pnlUsd > 0).length ?? 0;
  const first = state?.data?.firstTrade;

  return (
    <div className="flex flex-col gap-3">
      <div className="flex flex-wrap items-end justify-between gap-2">
        <div className="text-ink-muted flex items-center gap-1.5 font-mono text-xs tracking-wider uppercase">
          PnL calendar · {WINDOW}D
          <InfoTip>
            Realized PnL by UTC day: each sale less the wallet&apos;s average
            buy price for that token, from CoinGecko&apos;s wallet trades and
            PnL. Buys alone don&apos;t move a day.
          </InfoTip>
        </div>
        {state?.data && (
          <div className="flex items-baseline gap-3 font-mono text-xs">
            <span className="text-ink-muted">
              {green}/{state.data.days.length} green days
            </span>
            <span
              className={`text-sm font-semibold ${total > 0 ? "text-alive" : total < 0 ? "text-dead" : "text-ink-secondary"}`}
            >
              {signedUsd(total)}
            </span>
          </div>
        )}
      </div>

      <div className="grid grid-cols-7 gap-1">
        {WEEKDAYS.map((d, i) => (
          <span
            key={i}
            className="text-ink-muted pb-1 text-center font-mono text-xs"
          >
            {d}
          </span>
        ))}
        {cells.map((day, i) => {
          if (!day) return <span key={i} />;
          const d = byDay.get(day);
          const n = Number(day.slice(8));
          return (
            <div
              key={day}
              title={
                d
                  ? `${label(day)} · ${signedUsd(d.pnlUsd)} · ${d.trades} trades`
                  : `${label(day)} · no trades`
              }
              className={`border-line flex aspect-square flex-col justify-between border p-1.5 transition-colors sm:aspect-auto sm:h-20 lg:h-24 lg:p-2.5 ${
                !state
                  ? "bg-surface-pill animate-pulse"
                  : d
                    ? tint(d.pnlUsd, max)
                    : ""
              }`}
            >
              <span className="text-ink-muted font-mono text-xs leading-none">
                {n === 1 ? label(day) : n}
              </span>
              {d && (
                <span
                  className={`hidden truncate text-right font-mono text-base font-semibold sm:block lg:text-2xl ${
                    d.pnlUsd > 0
                      ? "text-alive"
                      : d.pnlUsd < 0
                        ? "text-dead"
                        : "text-ink-muted"
                  }`}
                >
                  {d.pnlUsd ? signedUsd(d.pnlUsd) : "·"}
                </span>
              )}
            </div>
          );
        })}
      </div>

      {state?.error && <p className="text-dead text-xs">{state.error}</p>}
      {state?.data &&
        (state.data.partial ? (
          <p className="text-ink-muted font-mono text-xs">
            Latest 1,000 trades · since {first && label(first)}
          </p>
        ) : (
          first &&
          first > iso(start) && (
            <p className="text-ink-muted font-mono text-xs">
              Trades since {label(first)}
            </p>
          )
        ))}
    </div>
  );
}

function todayParts(): [number, number, number] {
  const d = new Date();
  return [d.getUTCFullYear(), d.getUTCMonth(), d.getUTCDate()];
}
