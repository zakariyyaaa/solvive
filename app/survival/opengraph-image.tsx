import { connection } from "next/server";
import { ogFor, OG_SIZE } from "@/lib/og";
import { getSurvivalReport } from "@/lib/report";
import { dataSource } from "@/lib/coingecko";
import { pct } from "@/lib/format";

export const alt = "Solana launchpad survival";
export const size = OG_SIZE;
export const contentType = "image/png";

const DAY = 7;

export default async function Image() {
  await connection();
  return ogFor(async () => {
    const report = await getSurvivalReport(dataSource());
    const cohorts = report.launchpads
      .map((l) => ({ name: l.name, c: l.cohorts.find((c) => c.days === DAY) }))
      .filter((r) => r.c && r.c.sampled > 0);
    const sampled = cohorts.reduce((s, r) => s + r.c!.sampled, 0);
    const alive = cohorts.reduce((s, r) => s + r.c!.alive, 0);
    const best = [...cohorts].sort(
      (a, b) => b.c!.aliveRate - a.c!.aliveRate,
    )[0];
    if (!sampled) throw new Error("no cohort");
    return {
      eyebrow: `Launchpad survival · day ${DAY}`,
      value: `${pct(alive / sampled)} alive`,
      tone: "accent",
      insight: `${sampled} launches · best ${best.name} ${pct(best.c!.aliveRate)}`,
    };
  });
}
