import { connection } from "next/server";
import { ogFor, OgSeasonBar, OG_SIZE } from "@/lib/og";
import { getMemecoinSeason } from "@/lib/metrics/memecoinSeason";

export const alt = "Memecoin Season Index";
export const size = OG_SIZE;
export const contentType = "image/png";

export default async function Image() {
  await connection();
  return ogFor(async () => {
    const { d30 } = await getMemecoinSeason();
    const beat = d30.rows.filter((r) => r.beatsSol).length;
    return {
      eyebrow: "Memecoin Season · 30D",
      value: `${d30.index} · ${d30.label}`,
      tone: d30.index >= 75 ? "alive" : d30.index <= 25 ? "violet" : "accent",
      insight: `${beat}/${d30.rows.length} top memes beat SOL`,
      visual: <OgSeasonBar index={d30.index} />,
    };
  });
}
