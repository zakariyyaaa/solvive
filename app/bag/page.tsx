import { Suspense } from "react";
import { connection } from "next/server";
import type { Metadata } from "next";
import { BagCheck } from "@/components/BagCheck";
import { PageHeader, Pending } from "@/components/PageHeader";
import { getSurvivalReport } from "@/lib/report";
import { dataSource } from "@/lib/coingecko";

export const metadata: Metadata = { title: "Your bag" };

async function Bag() {
  await connection();
  return <BagCheck report={await getSurvivalReport(dataSource())} />;
}

export default function BagPage() {
  return (
    <>
      <PageHeader eyebrow="Wallet" title="Is your bag still alive?">
        Every launchpad token in a Solana wallet, checked against the same rule as the survival study.
      </PageHeader>
      <Suspense fallback={<Pending label="Loading survival odds…" />}>
        <Bag />
      </Suspense>
    </>
  );
}
