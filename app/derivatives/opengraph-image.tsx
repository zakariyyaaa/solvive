import { connection } from "next/server";
import { ogFor, OG_SIZE } from "@/lib/og";
import { getSolDerivatives } from "@/lib/metrics/derivatives";
import { usd } from "@/lib/format";

export const alt = "SOL funding and open interest";
export const size = OG_SIZE;
export const contentType = "image/png";

export default async function Image() {
  await connection();
  return ogFor(async () => {
    const d = await getSolDerivatives();
    const f = d.weightedFunding;
    const flat = Math.abs(f) < 0.001;
    return {
      eyebrow: "SOL perps · funding",
      value: `${f >= 0 ? "+" : ""}${f.toFixed(flat ? 6 : 4)}%`,
      tone: flat ? "ink" : f >= 0 ? "alive" : "dead",
      insight: `${flat ? "Flat" : f >= 0 ? "Longs pay" : "Shorts pay"} · ${usd(d.openInterest)} OI`,
    };
  });
}
