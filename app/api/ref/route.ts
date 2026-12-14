import { randomBytes } from "node:crypto";
import { NextResponse, type NextRequest } from "next/server";
import { isSolanaAddress } from "@/lib/bag";
import { recordClick } from "@/lib/levels";
import { SESSION_COOKIE, fingerprint, unseal } from "@/lib/session";

const VISITOR_COOKIE = "sv_vid";
const YEAR = 60 * 60 * 24 * 365;

// Called once when someone lands on a page with ?ref=<wallet>.
export async function POST(request: NextRequest) {
  const { ref } = ((await request.json().catch(() => null)) ?? {}) as {
    ref?: string;
  };
  const visitor =
    request.cookies.get(VISITOR_COOKIE)?.value ??
    randomBytes(16).toString("hex");
  const self = unseal(request.cookies.get(SESSION_COOKIE)?.value);
  const ip =
    request.headers.get("x-forwarded-for")?.split(",")[0]?.trim() ||
    request.headers.get("x-real-ip") ||
    "unknown";

  const counted =
    !!ref &&
    isSolanaAddress(ref) &&
    ref !== self &&
    (await recordClick(ref, fingerprint(visitor), fingerprint(ip)));

  const res = NextResponse.json({ counted });
  res.cookies.set(VISITOR_COOKIE, visitor, {
    httpOnly: true,
    sameSite: "lax",
    secure: process.env.NODE_ENV === "production",
    path: "/",
    maxAge: YEAR,
  });
  return res;
}
