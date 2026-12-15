"use client";

import { useState, type ReactNode } from "react";
import { Card, CardHeader, Segmented } from "./Card";
import { BarList, type Bar } from "./charts/BarList";

const VIEWS = ["Bars", "Table"] as const;
const MAP_VIEWS = ["Map", "Table"] as const;

export type Row = Bar & { cells?: string[] };

export function BarPanel({
  eyebrow,
  title,
  rows,
  diverging = false,
  labelHeader,
  valueHeader,
  extraHeaders = [],
  share = !diverging,
  className = "",
  chart,
  children,
}: {
  eyebrow?: string;
  title: string;
  rows: Row[];
  diverging?: boolean;
  labelHeader: string;
  valueHeader: string;
  extraHeaders?: string[];
  share?: boolean;
  className?: string;
  // Replaces the bars with a chart of its own, shown as "Map".
  chart?: ReactNode;
  children?: ReactNode;
}) {
  const views = chart ? MAP_VIEWS : VIEWS;
  const [view, setView] = useState<string>(views[0]);
  return (
    <Card className={className}>
      <CardHeader eyebrow={eyebrow} title={title}>
        <Segmented
          options={views}
          value={view}
          onChange={setView}
          label={`${title} view`}
        />
      </CardHeader>
      <div className="mt-4">
        {view === "Map" ? (
          chart
        ) : view === "Bars" ? (
          <BarList bars={rows} diverging={diverging} />
        ) : (
          <BarTable
            rows={rows}
            labelHeader={labelHeader}
            valueHeader={valueHeader}
            extraHeaders={extraHeaders}
            share={share}
          />
        )}
      </div>
      {children}
    </Card>
  );
}

function BarTable({
  rows,
  labelHeader,
  valueHeader,
  extraHeaders,
  share,
}: {
  rows: Row[];
  labelHeader: string;
  valueHeader: string;
  extraHeaders: string[];
  share: boolean;
}) {
  const total = rows.reduce((sum, r) => sum + Math.abs(r.value), 0);
  return (
    <div className="overflow-x-auto">
      <table className="w-full text-sm">
        <thead>
          <tr className="border-line-strong text-ink-muted border-b text-xs tracking-wide uppercase">
            <th className="hidden w-10 py-2 pr-3 text-left font-medium sm:table-cell">
              #
            </th>
            <th className="py-2 pr-3 text-left font-medium">{labelHeader}</th>
            <th className="py-2 pl-3 text-right font-medium whitespace-nowrap">
              {valueHeader}
            </th>
            {extraHeaders.map((h) => (
              <th
                key={h}
                className="hidden py-2 pl-3 text-right font-medium whitespace-nowrap sm:table-cell"
              >
                {h}
              </th>
            ))}
            {share && (
              <th className="hidden py-2 pl-3 text-right font-medium sm:table-cell">
                Share
              </th>
            )}
          </tr>
        </thead>
        <tbody>
          {rows.map((r, i) => (
            <tr
              key={r.key}
              className="border-line hover:bg-surface-pill border-b transition-colors last:border-0"
            >
              <td className="text-ink-muted hidden py-2 pr-3 font-mono sm:table-cell">
                {i + 1}
              </td>
              <td className="max-w-0 min-w-28 truncate py-2 pr-3 sm:min-w-40">
                {r.label}
              </td>
              <td
                className="py-2 pl-3 text-right font-mono font-medium whitespace-nowrap"
                style={
                  r.colour && r.colour !== "accent"
                    ? { color: `var(--color-${r.colour})` }
                    : undefined
                }
              >
                {r.display}
              </td>
              {r.cells?.map((cell, j) => (
                <td
                  key={extraHeaders[j] ?? j}
                  className="text-ink-secondary hidden py-2 pl-3 text-right font-mono whitespace-nowrap sm:table-cell"
                >
                  {cell}
                </td>
              ))}
              {share && (
                <td className="text-ink-secondary hidden py-2 pl-3 text-right font-mono sm:table-cell">
                  {total
                    ? ((Math.abs(r.value) / total) * 100).toFixed(1)
                    : "0.0"}
                  %
                </td>
              )}
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}
