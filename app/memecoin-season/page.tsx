import { Suspense } from "react";
import { connection } from "next/server";
import type { Metadata } from "next";
import { Pending, Unavailable } from "@/components/PageHeader";
import { SeasonView } from "@/components/SeasonView";
import { getMemecoinSeason } from "@/lib/metrics/memecoinSeason";
import { Reveal } from "@/components/Reveal";

export const metadata: Metadata = { title: "Memecoin Season" };

async function Season() {
  await connection();
  let season;
  try {
    season = await getMemecoinSeason();
  } catch (e) {
    return <Unavailable error={e} />;
  }
  return <SeasonView d30={season.d30} d7={season.d7} />;
}

export default function SeasonPage() {
  return (
    <Suspense fallback={<Pending label="Comparing memecoins with SOL…" />}>
      <Reveal>
        <Season />
      </Reveal>
    </Suspense>
  );
}
