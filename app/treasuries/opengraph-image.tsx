import { connection } from "next/server";
import { ogFor, OgShareBar, OG_SIZE } from "@/lib/og";
import { getSolTreasuries } from "@/lib/metrics/treasuries";
import { compact } from "@/lib/format";

export const alt = "Public companies holding SOL";
export const size = OG_SIZE;
export const contentType = "image/png";

export default async function Image() {
  await connection();
  return ogFor(async () => {
    const t = await getSolTreasuries();
    return {
      eyebrow: "SOL treasuries",
      value: `${compact(t.totalHoldings)} SOL`,
      tone: "accent",
      insight: `${t.companies.length} companies · ${t.supplyShare.toFixed(2)}% of supply`,
      visual: (
        <OgShareBar
          slices={t.companies.slice(0, 5).map((c) => ({
            label: c.symbol || c.name,
            share: c.share,
          }))}
        />
      ),
    };
  });
}
