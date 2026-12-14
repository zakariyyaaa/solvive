import Link from "next/link";
import { weeklyLeaders, type Leader } from "@/lib/tracker";
import { signedUsd, usd } from "@/lib/format";
import { ExpandableTable } from "./ExpandableTable";
import { Logo } from "./Logo";
import { Avatar } from "./Avatar";

const ROWS = 5;
const short = (a: string) => `${a.slice(0, 4)}…${a.slice(-4)}`;

function LeaderRow({ l, rank }: { l: Leader; rank: number }) {
  return (
    <tr className="group/row hover:bg-surface-pill transition-colors">
      <td className="text-ink-muted py-2.5 pr-2 font-mono text-xs">{rank}</td>
      <td className="py-2.5 pr-3">
        <Link
          href={`/bag?owner=${l.address}`}
          className="flex min-w-0 items-center gap-3"
        >
          <Avatar address={l.address} />
          <span className="group-hover/row:text-accent truncate font-mono text-sm font-semibold transition-colors">
            {short(l.address)}
          </span>
        </Link>
      </td>
      <td className="text-ink-secondary hidden py-2.5 pr-3 text-right font-mono text-sm whitespace-nowrap sm:table-cell">
        {l.balanceUsd != null ? usd(l.balanceUsd) : "—"}
      </td>
      <td className="text-alive py-2.5 pr-3 text-right font-mono text-sm whitespace-nowrap">
        {signedUsd(l.pnlUsd)}
      </td>
      <td className="py-2.5">
        <span className="flex justify-end gap-1">
          {l.holds.length ? (
            l.holds.map((h) => (
              <span
                key={h.address}
                title={h.symbol}
                className="border-line-strong border"
              >
                <Logo src={h.image} label={h.symbol} className="size-6" />
              </span>
            ))
          ) : (
            <span className="text-ink-muted font-mono text-xs">—</span>
          )}
        </span>
      </td>
    </tr>
  );
}

export async function TopWallets() {
  const leaders = await weeklyLeaders().catch(() => []);
  if (!leaders.length)
    return (
      <p className="text-ink-muted py-8 text-center text-sm">
        No winning wallets this week yet.
      </p>
    );
  const head = (
    <thead>
      <tr className="text-ink-muted border-line border-b text-left text-xs">
        <th className="w-6 pb-2 font-normal">#</th>
        <th className="pb-2 font-normal">Wallet</th>
        <th className="hidden w-24 pb-2 text-right font-normal sm:table-cell">
          Balance
        </th>
        <th className="w-28 pb-2 text-right font-normal">Realized 7D</th>
        <th className="w-32 pb-2 text-right font-normal">Holds</th>
      </tr>
    </thead>
  );
  return (
    <ExpandableTable
      locked
      head={head}
      total={leaders.length}
      rows={leaders.slice(0, ROWS).map((l, i) => (
        <LeaderRow key={l.address} l={l} rank={i + 1} />
      ))}
      more={
        leaders.length > ROWS
          ? leaders
              .slice(ROWS)
              .map((l, i) => (
                <LeaderRow key={l.address} l={l} rank={i + ROWS + 1} />
              ))
          : null
      }
    />
  );
}
