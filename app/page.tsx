import { Suspense } from "react";
import { connection } from "next/server";
import { Shell } from "@/components/Shell";
import { SurvivalView } from "@/components/SurvivalView";
import { BagCheck } from "@/components/BagCheck";
import { Method } from "@/components/Method";
import { Card } from "@/components/Card";
import { getSurvivalReport } from "@/lib/report";
import { dataSource } from "@/lib/coingecko";

async function Report() {
  // Sampling takes longer than the prerender budget, so build the report at
  // request time; "use cache" in getSurvivalReport still serves it for an hour.
  await connection();
  const report = await getSurvivalReport(dataSource());
  return (
    <>
      <SurvivalView report={report} />
      <BagCheck report={report} />
      <Method report={report} />
    </>
  );
}

function Loading() {
  return (
    <Card className="text-ink-secondary flex h-64 items-center justify-center text-sm">
      Sampling launches from five launchpads…
    </Card>
  );
}

export default function Home() {
  return (
    <Shell>
      <Suspense fallback={<Loading />}>
        <Report />
      </Suspense>
      <p className="text-ink-muted text-xs">Not financial advice.</p>
    </Shell>
  );
}
