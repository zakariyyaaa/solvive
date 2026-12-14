import { NextResponse, type NextRequest } from "next/server";
import { isSolanaAddress, readBag } from "@/lib/bag";

export async function GET(request: NextRequest) {
  const owner = request.nextUrl.searchParams.get("owner")?.trim() ?? "";
  if (!isSolanaAddress(owner)) {
    return NextResponse.json(
      { error: "That is not a Solana address." },
      { status: 400 },
    );
  }
  try {
    return NextResponse.json(await readBag(owner));
  } catch (e) {
    return NextResponse.json(
      { error: e instanceof Error ? e.message : "Lookup failed." },
      { status: 502 },
    );
  }
}
