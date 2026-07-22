import { NextRequest, NextResponse } from "next/server";
import { AUTH_COOKIE, pinHash } from "@/lib/auth";

export async function POST(req: NextRequest) {
  const { pin } = await req.json().catch(() => ({ pin: "" }));
  const expected = process.env.APP_PIN;

  if (!expected) {
    return NextResponse.json({ ok: true });
  }
  if (typeof pin !== "string" || pin !== expected) {
    return NextResponse.json({ error: "Nieprawidłowy PIN" }, { status: 401 });
  }

  const res = NextResponse.json({ ok: true });
  res.cookies.set(AUTH_COOKIE, await pinHash(expected), {
    httpOnly: true,
    secure: true,
    sameSite: "lax",
    maxAge: 60 * 60 * 24 * 365,
    path: "/",
  });
  return res;
}
