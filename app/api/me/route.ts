import { NextResponse, type NextRequest } from "next/server";
import { me } from "@/lib/levels";
import { SESSION_COOKIE, unseal } from "@/lib/session";

export async function GET(request: NextRequest) {
  const address = unseal(request.cookies.get(SESSION_COOKIE)?.value);
  if (!address) return NextResponse.json(null);
  return NextResponse.json(await me(address));
}
