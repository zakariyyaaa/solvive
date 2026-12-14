import { NextResponse, type NextRequest } from "next/server";
import { isSolanaAddress } from "@/lib/bag";
import { me, signIn } from "@/lib/levels";
import {
  NONCE_COOKIE,
  SESSION_COOKIE,
  nonceValid,
  seal,
  signInMessage,
  signedBy,
  unseal,
} from "@/lib/session";

const WEEK = 60 * 60 * 24 * 7;

export async function POST(request: NextRequest) {
  const body = (await request.json().catch(() => null)) as {
    address?: string;
    signature?: string;
  } | null;
  const address = body?.address ?? "";
  const nonce = unseal(request.cookies.get(NONCE_COOKIE)?.value);
  if (
    !isSolanaAddress(address) ||
    !body?.signature ||
    !nonce ||
    !nonceValid(nonce)
  ) {
    return NextResponse.json(
      { error: "Sign-in expired. Try again." },
      { status: 400 },
    );
  }
  const signature = Buffer.from(body.signature, "base64");
  if (!signedBy(address, signInMessage(address, nonce), signature)) {
    return NextResponse.json(
      { error: "That signature doesn't match the wallet." },
      { status: 401 },
    );
  }
  await signIn(address);
  const res = NextResponse.json(await me(address));
  res.cookies.delete(NONCE_COOKIE);
  res.cookies.set(SESSION_COOKIE, seal(address), {
    httpOnly: true,
    sameSite: "lax",
    secure: process.env.NODE_ENV === "production",
    path: "/",
    maxAge: WEEK,
  });
  return res;
}
