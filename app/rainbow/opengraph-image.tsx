import { connection } from "next/server";
import { ogFor, OG_SIZE } from "@/lib/og";
import { BANDS, getRainbow, RAINBOW_COINS } from "@/lib/metrics/rainbow";
import { usd } from "@/lib/format";

export const alt = "Rainbow chart: price against its log trend";
export const size = OG_SIZE;
export const contentType = "image/png";

// Matches the page's default coin; ?coin= variants share this image.
const COIN = "bitcoin";

export default async function Image() {
  await connection();
  return ogFor(async () => {
    const r = await getRainbow(COIN);
    const vsTrend = (r.price / r.trend - 1) * 100;
    return {
      eyebrow: `${RAINBOW_COINS[COIN].symbol} rainbow`,
      value: BANDS[r.band].label,
      tone: "accent",
      insight: `${usd(r.price)} · ${vsTrend >= 0 ? "+" : ""}${vsTrend.toFixed(0)}% vs trend`,
    };
  });
}
