import { connection } from "next/server";
import { ogFor, OgShareBar, OG_SIZE } from "@/lib/og";
import { getNarratives } from "@/lib/metrics/narratives";

export const alt = "Solana narrative rotation";
export const size = OG_SIZE;
export const contentType = "image/png";

export default async function Image() {
  await connection();
  return ogFor(async () => {
    const { narratives } = await getNarratives();
    const top = narratives[0];
    const total = narratives.reduce((s, n) => s + n.share, 0);
    return {
      eyebrow: "Narrative rotation · 7D",
      value: top.name,
      tone: "accent",
      insight: `+${((top.share - top.sharePrev) * 100).toFixed(1)}pt of Solana mcap`,
      visual: (
        <OgShareBar
          slices={[...narratives]
            .sort((a, b) => b.share - a.share)
            .map((n) => ({ label: n.name, share: n.share / total }))}
        />
      ),
    };
  });
}
