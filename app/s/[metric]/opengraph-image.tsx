import { connection } from "next/server";
import { ogFor, OG_SIZE } from "@/lib/og";
import { SHARE_CARDS } from "@/lib/shareCards";

export const alt = "A Solvive metric";
export const size = OG_SIZE;
export const contentType = "image/png";

export default async function Image({
  params,
}: {
  params: Promise<{ metric: string }>;
}) {
  const { metric } = await params;
  await connection();
  return ogFor(() => {
    const card = SHARE_CARDS[metric];
    if (!card) throw new Error(`no share card ${metric}`);
    return card.build();
  });
}
