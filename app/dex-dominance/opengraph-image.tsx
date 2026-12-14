import { connection } from "next/server";
import { ogFor, OgShareBar, OG_SIZE } from "@/lib/og";
import { getDexDominance } from "@/lib/metrics/dex";

export const alt = "Solana DEX dominance";
export const size = OG_SIZE;
export const contentType = "image/png";

export default async function Image() {
  await connection();
  return ogFor(async () => {
    const { dexes, poolCount } = await getDexDominance();
    return {
      eyebrow: "DEX dominance · 24H",
      value: `${dexes[0].name} ${(dexes[0].share * 100).toFixed(0)}%`,
      tone: "accent",
      insight: `of volume in the top ${poolCount} Solana pools`,
      visual: (
        <OgShareBar
          slices={dexes.map((d) => ({ label: d.name, share: d.share }))}
        />
      ),
    };
  });
}
