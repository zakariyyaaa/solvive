import { connection } from "next/server";
import { BANDS, getSolRainbow } from "@/lib/metrics/rainbow";
import { getMemecoinSeason } from "@/lib/metrics/memecoinSeason";
import { getSolDerivatives } from "@/lib/metrics/derivatives";
import { getDexDominance } from "@/lib/metrics/dex";
import { getSolTreasuries } from "@/lib/metrics/treasuries";
import { compact, signedPct, usd } from "@/lib/format";

type Item = { label: string; value: string; tone?: "alive" | "dead" | "accent" };

async function items(): Promise<Item[]> {
  const [rainbow, season, perps, dex, treasuries] = await Promise.allSettled([
    getSolRainbow(),
    getMemecoinSeason(),
    getSolDerivatives(),
    getDexDominance(),
    getSolTreasuries(),
  ]);
  const out: Item[] = [];
  if (rainbow.status === "fulfilled") {
    const r = rainbow.value;
    out.push({ label: "SOL", value: usd(r.price) });
    out.push({ label: "Rainbow", value: `${BANDS[r.band].label} ${r.z > 0 ? "+" : ""}${r.z.toFixed(2)}σ`, tone: "accent" });
  }
  if (season.status === "fulfilled") {
    const s = season.value.d30;
    out.push({ label: "Memecoin index", value: `${s.index}/100`, tone: s.index >= 50 ? "alive" : "dead" });
    out.push({ label: "SOL 30d", value: signedPct(s.solChange), tone: s.solChange >= 0 ? "alive" : "dead" });
  }
  if (perps.status === "fulfilled") {
    const p = perps.value;
    out.push({ label: "Funding", value: `${p.weightedFunding >= 0 ? "+" : ""}${p.weightedFunding.toFixed(Math.abs(p.weightedFunding) < 0.001 ? 6 : 4)}%`, tone: p.weightedFunding >= 0 ? "alive" : "dead" });
    out.push({ label: "SOL OI", value: usd(p.openInterest) });
  }
  if (dex.status === "fulfilled" && dex.value.dexes[0]) {
    const d = dex.value.dexes[0];
    out.push({ label: d.name, value: `${(d.share * 100).toFixed(0)}% of DEX volume` });
  }
  if (treasuries.status === "fulfilled") {
    out.push({ label: "Treasuries", value: `${compact(treasuries.value.totalHoldings)} SOL` });
  }
  return out;
}

function Row({ list }: { list: Item[] }) {
  return (
    <>
      {list.map((i) => (
        <span key={i.label} className="flex shrink-0 items-center gap-2 px-5">
          <span className="text-ink-secondary">{i.label}</span>
          <span
            className={
              i.tone === "alive" ? "text-alive" : i.tone === "dead" ? "text-dead" : i.tone === "accent" ? "text-accent" : "text-ink"
            }
          >
            {i.value}
          </span>
          <span className="bg-line-strong ml-5 size-1.5" />
        </span>
      ))}
    </>
  );
}

export async function LiveTicker() {
  await connection();
  const list = await items();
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
