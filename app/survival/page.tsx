import { Suspense } from "react";
import { connection } from "next/server";
import type { Metadata } from "next";
import { SurvivalView } from "@/components/SurvivalView";
import { Method } from "@/components/Method";
import { Pending } from "@/components/PageHeader";
import { getSurvivalReport } from "@/lib/report";
import { dataSource } from "@/lib/coingecko";
import { Reveal } from "@/components/Reveal";

export const metadata: Metadata = { title: "Launchpad Survival" };

async function Report() {
  // Sampling takes longer than the prerender budget, so build the report at
  // request time; "use cache" in getSurvivalReport still serves it for an hour.
  await connection();
  const report = await getSurvivalReport(dataSource());
  return (
    <>
      <SurvivalView report={report} />
      <Method report={report} />
    </>
  );
}

export default function SurvivalPage() {
  return (
    <Suspense
      fallback={<Pending label="Sampling launches from five launchpads…" />}
    >
      <Reveal>
        <Report />
      </Reveal>
    </Suspense>
  );
}
