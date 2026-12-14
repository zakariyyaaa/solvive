import { connection } from "next/server";
import { ogFor, OG_SIZE } from "@/lib/og";
import { getOdds } from "@/lib/metrics/odds";

export const alt = "Solvive: who survives on Solana";
export const size = OG_SIZE;
export const contentType = "image/png";

const twoSig = new Intl.NumberFormat("en-US", { maximumSignificantDigits: 2 });

export default async function Image() {
  await connection();
  return ogFor(async () => {
    const odds = await getOdds();
    return {
      eyebrow: "Launch to listing on pump.fun",
      value: twoSig.format(odds.oneIn),
      tone: "accent",
      insight: "launches per CoinGecko listing",
    };
  });
}
