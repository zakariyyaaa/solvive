import type { NextRequest } from "next/server";
import { ogFor } from "@/lib/og";
import { isSolanaAddress, readBag } from "@/lib/bag";
import { signedUsd, usd } from "@/lib/format";

export async function GET(request: NextRequest) {
  const owner = request.nextUrl.searchParams.get("owner")?.trim() ?? "";
  return ogFor(async () => {
    if (!isSolanaAddress(owner)) throw new Error("not a wallet");
    const bag = await readBag(owner);
    const alive = bag.launchpadTokens.filter((t) => t.alive).length;
    const short = `${owner.slice(0, 4)}…${owner.slice(-4)}`;
    const tokens = `${alive}/${bag.launchpadTokens.length} tokens alive`;
    const w = bag.wallet;
    const pnl = w ? w.realizedUsd + w.unrealizedUsd : 0;
    return {
      eyebrow: "Wallet · all-time",
      value: w ? `PnL ${signedUsd(pnl)}` : `${alive} alive`,
      tone: !w ? "accent" : pnl > 0 ? "alive" : pnl < 0 ? "dead" : "ink",
      insight: `${short} · ${w ? `${usd(w.valueUsd)} held · ` : ""}${tokens}`,
    };
  });
}
