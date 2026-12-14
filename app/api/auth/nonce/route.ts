import { NextResponse, type NextRequest } from "next/server";
import { isSolanaAddress } from "@/lib/bag";
import { NONCE_COOKIE, newNonce, seal, signInMessage } from "@/lib/session";

export async function GET(request: NextRequest) {
  const address = request.nextUrl.searchParams.get("address") ?? "";
  if (!isSolanaAddress(address)) {
    return NextResponse.json(
      { error: "That is not a Solana address." },
      { status: 400 },
    );
  }
  const nonce = newNonce();
  const res = NextResponse.json({ message: signInMessage(address, nonce) });
  res.cookies.set(NONCE_COOKIE, seal(nonce), {
    httpOnly: true,
    sameSite: "lax",
    secure: process.env.NODE_ENV === "production",
    path: "/",
    maxAge: 300,
  });
  return res;
}
