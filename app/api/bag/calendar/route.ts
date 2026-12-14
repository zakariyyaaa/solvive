import { NextResponse, type NextRequest } from "next/server";
import { isSolanaAddress } from "@/lib/bag";
import { pnlCalendar } from "@/lib/calendar";

export async function GET(request: NextRequest) {
  const owner = request.nextUrl.searchParams.get("owner")?.trim() ?? "";
  if (!isSolanaAddress(owner))
    return NextResponse.json(
      { error: "That is not a Solana address." },
      { status: 400 },
    );
  try {
    return NextResponse.json(await pnlCalendar(owner));
  } catch (e) {
    return NextResponse.json(
      { error: e instanceof Error ? e.message : "Calendar failed." },
      { status: 502 },
    );
  }
}
