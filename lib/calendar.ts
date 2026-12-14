import "server-only";
import { walletPnl, walletTrades, type WalletTrade } from "./coingecko";
import { num } from "./survival";

export const CALENDAR_DAYS = 30;
const MAX_PAGES = 10;

export type PnlDay = { day: string; pnlUsd: number; trades: number };

export type PnlCalendar = {
  days: PnlDay[];
  totalUsd: number;
  // The oldest trade CoinGecko returned, inside or before the window.
  firstTrade: string | null;
  // True when the page cap stopped before the window's start.
  partial: boolean;
};

async function recentTrades(owner: string, since: number) {
  const out: WalletTrade[] = [];
  let cursor: string | undefined;
  for (let page = 0; page < MAX_PAGES; page++) {
    const res = await walletTrades(owner, cursor);
    out.push(...res.data);
    const oldest = res.data.at(-1)?.attributes.block_timestamp;
    cursor = res.meta?.next_cursor ?? undefined;
    if (!cursor || !oldest || Date.parse(oldest) < since)
      return { trades: out, complete: true };
  }
  return { trades: out, complete: false };
}

// Realized PnL by day: each sale's proceeds less its tokens at the wallet's
// average buy price, which CoinGecko's PnL endpoint gives per token.
export async function pnlCalendar(owner: string): Promise<PnlCalendar> {
  const since = Date.now() - CALENDAR_DAYS * 86_400_000;
  const [{ trades, complete }, pnl] = await Promise.all([
    recentTrades(owner, since),
    walletPnl(owner).catch(() => null),
  ]);
  const avgBuy = new Map(
    (pnl?.token_stats ?? []).map((t) => [
      t.address,
      num(t.average_buy_price_usd),
    ]),
  );

  const byDay = new Map<string, PnlDay>();
  for (const { attributes: a } of trades) {
    if (a.is_anomalous || Date.parse(a.block_timestamp) < since) continue;
    const day = a.block_timestamp.slice(0, 10);
    const entry = byDay.get(day) ?? { day, pnlUsd: 0, trades: 0 };
    entry.trades++;
    const cost = avgBuy.get(a.from_token_address);
    if (a.kind === "sell" && cost != null)
      entry.pnlUsd += num(a.volume_in_usd) - num(a.from_token_amount) * cost;
    byDay.set(day, entry);
  }
  const days = [...byDay.values()].sort((x, y) => x.day.localeCompare(y.day));
  return {
    days,
    totalUsd: days.reduce((s, d) => s + d.pnlUsd, 0),
    firstTrade: trades.at(-1)?.attributes.block_timestamp.slice(0, 10) ?? null,
    partial: !complete,
  };
}
