"use client";

import { useState } from "react";
import type { SurvivalReport } from "@/lib/report";
import { COHORT_DAYS } from "@/lib/launchpads";
import { pct, usd } from "@/lib/format";
import { Card, CardHeader, Eyebrow, Segmented } from "./Card";
import { SERIES, SurvivalChart } from "./SurvivalChart";

function pooled(report: SurvivalReport, days: number) {
  let sampled = 0;
  let alive = 0;
  for (const l of report.launchpads) {
    const c = l.cohorts.find((c) => c.days === days);
    if (c) {
      sampled += c.sampled;
      alive += c.alive;
    }
  }
  return { sampled, alive, rate: sampled ? alive / sampled : 0 };
}

export function SurvivalView({ report }: { report: SurvivalReport }) {
  const [day, setDay] = useState<number>(7);
  const all = pooled(report, day);
  const ranked = report.launchpads
    .map((l, i) => ({ l, i, c: l.cohorts.find((c) => c.days === day) }))
    .sort((a, b) => (b.c?.aliveRate ?? -1) - (a.c?.aliveRate ?? -1));
  const withData = ranked.filter((r) => r.c && r.c.sampled > 0);
  const best = withData[0];
  const worst = withData.at(-1);

  const shareText =
    best && worst && best.c!.aliveRate > worst.c!.aliveRate
      ? `Of Solana tokens launched ${day} day${day === 1 ? "" : "s"} ago, ${pct(all.rate)} still trade. ` +
        `Best: ${best.l.name} (${pct(best.c!.aliveRate)}). Worst: ${worst.l.name} (${pct(worst.c!.aliveRate)}). ` +
        `Data: @coingecko`
      : all.sampled
        ? `Of ${all.sampled} Solana tokens launched ${day} day${day === 1 ? "" : "s"} ago on 5 launchpads, ${pct(all.rate)} still trade with real liquidity. Data: @coingecko`
        : "";

  const graduatedKnown = report.launchpads.reduce(
    (n, l) => n + (l.cohorts.find((c) => c.days === day)?.graduatedKnown ?? 0),
    0,
  );
  const graduated = report.launchpads.reduce(
    (n, l) => n + (l.cohorts.find((c) => c.days === day)?.graduated ?? 0),
    0,
  );
  const stats = [
    {
      label: `Alive at day ${day}`,
      value: all.sampled ? pct(all.rate) : "n/a",
      note: all.sampled
        ? `${all.alive} of ${all.sampled} launches`
        : "no launches sampled",
    },
    {
      label: "Graduated",
      value: graduatedKnown ? pct(graduated / graduatedKnown) : "n/a",
      note: "left the bonding curve",
    },
    best && best.c!.aliveRate > 0
      ? {
          label: "Best launchpad",
          value: best.l.name,
          note: `${pct(best.c!.aliveRate)} alive`,
        }
      : {
          label: "Best launchpad",
          value: "None",
          note: "no launchpad kept a launch alive",
        },
    worst && best && worst.c!.aliveRate < best.c!.aliveRate
      ? {
          label: "Worst launchpad",
          value: worst.l.name,
          note: `${pct(worst.c!.aliveRate)} alive`,
        }
      : {
          label: "Worst launchpad",
          value: "All tied",
          note: "every launchpad scores the same",
        },
  ];

  return (
    <>
      {report.source === "public-preview" && (
        <div className="bg-warn-soft text-warn rounded-2xl px-5 py-3 text-sm">
          <strong className="font-semibold">Preview data.</strong> Set{" "}
          <code>COINGECKO_API_KEY</code> for real cohorts.
        </div>
      )}

      <div className="flex flex-wrap items-end justify-between gap-4 pt-2">
        <div className="max-w-3xl">
          <Eyebrow>Solana launchpad survival</Eyebrow>
          <h1 className="mt-2 text-3xl leading-tight font-semibold tracking-tight md:text-4xl">
            {all.sampled ? (
              <>
                <span className="text-accent">{pct(all.rate)}</span> still trade
                after {day}d.
              </>
            ) : (
              <>Alive after {day}d?</>
            )}
          </h1>
          <p className="text-ink-secondary mt-2 text-sm">
            Alive = {usd(report.rule.minLiquidityUsd)}+ liquidity and{" "}
            {usd(report.rule.minVolume24hUsd)}+ 24h volume.
          </p>
        </div>
        <div className="flex items-center gap-3">
          <Segmented
            options={COHORT_DAYS}
            value={day as (typeof COHORT_DAYS)[number]}
            onChange={setDay}
            label="Days since launch"
            format={(d) => `${d}d`}
          />
          {shareText && (
            <a
              href={`https://x.com/intent/post?text=${encodeURIComponent(shareText)}`}
              target="_blank"
              rel="noreferrer"
              className="bg-accent text-ink-inverse hover:bg-accent-hover px-4 py-2 text-sm font-medium transition-colors"
            >
              Share on X
            </a>
          )}
        </div>
      </div>

      <div className="grid grid-cols-2 tiles lg:grid-cols-4">
        {stats.map((s) => (
          <Card key={s.label} className="flex flex-col gap-1">
            <p className="text-ink-secondary text-sm">{s.label}</p>
            <p className="truncate text-2xl font-semibold tracking-tight">
              {s.value}
            </p>
            <p className="text-ink-muted text-xs">{s.note}</p>
          </Card>
        ))}
      </div>

      <div className="grid grid-cols-1 tiles lg:grid-cols-5">
        <Card id="curve" className="lg:col-span-3">
          <CardHeader eyebrow="Survival curve" title="Alive by day" />
          <div className="mt-4">
            <SurvivalChart launchpads={report.launchpads} selectedDay={day} />
          </div>
        </Card>

        <Card className="flex flex-col gap-4 lg:col-span-2">
          <CardHeader
            eyebrow={`Still standing at day ${day}`}
            title="Biggest survivors"
          />
          <ul className="flex flex-col gap-2">
            {ranked
              .flatMap(({ l, c }) =>
                (c?.survivors ?? []).map((s) => ({ s, l })),
              )
              .sort((a, b) => b.s.liquidityUsd - a.s.liquidityUsd)
              .slice(0, 6)
              .map(({ s, l }) => (
                <li
                  key={s.address}
                  className="bg-surface-sunken flex items-center gap-3 rounded-2xl px-3 py-2.5"
                >
                  {s.imageUrl ? (
                    // eslint-disable-next-line @next/next/no-img-element -- token logos come from many hosts
                    <img src={s.imageUrl} alt="" className="size-8" />
                  ) : (
                    <span className="bg-surface-pill text-ink-secondary flex size-8 items-center justify-center text-xs font-semibold">
                      {s.symbol.slice(0, 2)}
                    </span>
                  )}
                  <div className="min-w-0 flex-1">
                    <a
                      href={`https://www.geckoterminal.com/solana/tokens/${s.address}`}
                      target="_blank"
                      rel="noreferrer"
                      className="block truncate text-sm font-medium hover:underline"
                    >
                      {s.symbol}
                    </a>
                    <p className="text-ink-muted truncate text-xs">{l.name}</p>
                  </div>
                  <div className="text-right text-sm">
                    <p className="font-medium">{usd(s.liquidityUsd)}</p>
                    <p className="text-ink-muted text-xs">liquidity</p>
                  </div>
                </li>
              ))}
            {!withData.some((r) => r.c!.alive > 0) && (
              <li className="text-ink-muted text-sm">
                No launch from this cohort cleared the bar.
              </li>
            )}
          </ul>
        </Card>
      </div>

      <Card id="launchpads" className="overflow-x-auto p-0">
        <div className="p-3">
          <CardHeader eyebrow="Launchpads" title={`Ranked at day ${day}`} />
        </div>
        <table className="w-full text-sm sm:min-w-xl">
          <thead>
            <tr className="text-ink-muted border-line border-b text-left text-xs uppercase">
              <th className="px-3 py-3 font-medium">Launchpad</th>
              <th className="px-3 py-3 font-medium">Alive at day {day}</th>
              <th className="hidden px-3 py-3 text-right font-medium sm:table-cell">
                Sampled
              </th>
              <th className="hidden px-3 py-3 text-right font-medium sm:table-cell">
                Graduated
              </th>
            </tr>
          </thead>
          <tbody>
            {ranked.map(({ l, i, c }) => (
              <tr key={l.dex} className="border-line border-b last:border-0">
                <td className="px-3 py-4">
                  <div className="flex items-center gap-2.5">
                    <span
                      className="size-2.5"
                      style={{
                        background: `var(--color-${SERIES[i % SERIES.length]})`,
                      }}
                    />
                    <a
                      href={l.site}
                      target="_blank"
                      rel="noreferrer"
                      className="font-medium hover:underline"
                    >
                      {l.name}
                    </a>
                  </div>
                </td>
                <td className="px-3 py-4">
                  {l.error ? (
                    <span className="text-dead text-xs">
                      Couldn&apos;t load: {l.error.slice(0, 80)}
                    </span>
                  ) : c && c.sampled ? (
                    <div className="flex items-center gap-3">
                      <span className="w-12 font-semibold font-mono tabular-nums">
                        {pct(c.aliveRate)}
                      </span>
                      <div
                        className="bg-surface-pill relative h-2 w-20 sm:w-40"
                        title="95% confidence interval"
                      >
                        <div
                          className="bg-accent-soft absolute inset-y-0"
                          style={{
                            left: `${c.interval[0] * 100}%`,
                            width: `${(c.interval[1] - c.interval[0]) * 100}%`,
                          }}
                        />
                        <div
                          className="bg-accent absolute inset-y-0 left-0"
                          style={{ width: `${c.aliveRate * 100}%` }}
                        />
                      </div>
                      <span className="text-ink-muted hidden font-mono text-xs tabular-nums sm:inline">
                        ±
                        {Math.round(
                          ((c.interval[1] - c.interval[0]) / 2) * 100,
                        )}
                        pt
                      </span>
                    </div>
                  ) : (
                    <span className="text-ink-muted">No launches sampled</span>
                  )}
                </td>
                <td className="text-ink-secondary hidden px-3 py-4 text-right font-mono tabular-nums sm:table-cell">
                  {c?.sampled ?? 0}
                </td>
                <td className="text-ink-secondary hidden px-3 py-4 text-right font-mono tabular-nums sm:table-cell">
                  {c && c.graduatedKnown
                    ? pct(c.graduated / c.graduatedKnown)
                    : "n/a"}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </Card>
    </>
  );
}
