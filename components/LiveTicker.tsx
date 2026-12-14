import Link from "next/link";
import { connection } from "next/server";
import { getTickerPrices, type TickerPrice } from "@/lib/metrics/market";

const wholeUsd = new Intl.NumberFormat("en-US", {
  style: "currency",
  currency: "USD",
  maximumFractionDigits: 0,
});
const centsUsd = new Intl.NumberFormat("en-US", {
  style: "currency",
  currency: "USD",
  minimumFractionDigits: 2,
});
// Meme tokens trade far below a cent, so keep four significant digits instead of fixed decimals.
const smallUsd = new Intl.NumberFormat("en-US", {
  style: "currency",
  currency: "USD",
  maximumSignificantDigits: 4,
});

function price(n: number) {
  if (n >= 1000) return wholeUsd.format(n);
  if (n >= 1) return centsUsd.format(n);
  return smallUsd.format(n);
}

function Row({ list }: { list: TickerPrice[] }) {
  return (
    <>
      {list.map((t) => (
        <Link
          key={t.id}
          href={`/token/${t.id}`}
          className="group/tick hover:bg-surface flex shrink-0 items-center gap-2 px-5 transition-colors"
        >
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img src={t.image} alt="" className="size-4 shrink-0" />
          <span className="text-ink-secondary group-hover/tick:text-accent transition-colors">
            {t.symbol}
          </span>
          <span className="text-ink">{price(t.price)}</span>
          <span className={t.change24h >= 0 ? "text-alive" : "text-dead"}>
            {t.change24h >= 0 ? "+" : ""}
            {t.change24h.toFixed(1)}%
          </span>
        </Link>
      ))}
    </>
  );
}

export async function LiveTicker() {
  await connection();
  let list: TickerPrice[];
  try {
    list = await getTickerPrices();
  } catch {
    return null;
  }
  if (!list.length) return null;
  return (
    <div className="flex min-w-0 flex-1 items-center overflow-hidden font-mono text-sm">
      {/* Two copies of the row so the -50% loop lands seamlessly. */}
      <div className="ticker-track flex w-max">
        <Row list={list} />
        <Row list={list} />
      </div>
    </div>
  );
}
