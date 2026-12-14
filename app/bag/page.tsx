import { Suspense } from "react";
import { connection } from "next/server";
import type { Metadata } from "next";
import { BagCheck } from "@/components/BagCheck";
import { PageHeader, Pending } from "@/components/PageHeader";
import { getSurvivalReport } from "@/lib/report";
import { dataSource } from "@/lib/coingecko";
import { isSolanaAddress, readBag } from "@/lib/bag";
import { Reveal } from "@/components/Reveal";

export async function generateMetadata({
  searchParams,
}: {
  searchParams: Search;
}): Promise<Metadata> {
  const owner = (await searchParams).owner?.trim();
  if (!owner || !isSolanaAddress(owner)) return { title: "Your bag" };
  return {
    title: "Your bag",
    openGraph: {
      images: [{ url: `/bag/og?owner=${owner}`, width: 1200, height: 630 }],
    },
  };
}

type Search = Promise<{ owner?: string }>;

// A wallet linked from elsewhere (?owner=) is checked on the server, so the
// page opens with its result.
async function Bag({ searchParams }: { searchParams: Search }) {
  await connection();
  const owner = (await searchParams).owner?.trim();
  const valid = owner && isSolanaAddress(owner) ? owner : undefined;
  const [report, bag] = await Promise.all([
    getSurvivalReport(dataSource()),
    valid ? readBag(valid).catch(() => null) : null,
  ]);
  return <BagCheck report={report} owner={valid} initial={bag} />;
}

export default function BagPage({ searchParams }: { searchParams: Search }) {
  return (
    <>
      <PageHeader eyebrow="Wallet" title="Is your bag still alive?">
        Launchpad tokens in a wallet, checked with the survival rule.
      </PageHeader>
      <Suspense fallback={<Pending label="Loading survival odds…" />}>
        <Reveal>
          <Bag searchParams={searchParams} />
        </Reveal>
      </Suspense>
    </>
  );
}
