import { NextRequest, NextResponse } from "next/server";
import { AUTH_COOKIE, pinHash } from "@/lib/auth";

export async function middleware(req: NextRequest) {
  const { pathname } = req.nextUrl;

  if (pathname === "/login" || pathname === "/api/auth") {
    return NextResponse.next();
  }

  const pin = process.env.APP_PIN;
  if (!pin) return NextResponse.next(); // no PIN configured -> open access

  const cookie = req.cookies.get(AUTH_COOKIE)?.value;
  const expected = await pinHash(pin);

  if (cookie === expected) return NextResponse.next();

  if (pathname.startsWith("/api/")) {
    return NextResponse.json({ error: "unauthorized" }, { status: 401 });
  }
  const url = req.nextUrl.clone();
  url.pathname = "/login";
  return NextResponse.redirect(url);
}

export const config = {
  matcher: ["/((?!_next/static|_next/image|favicon.ico|icon.svg|manifest.json).*)"],
};
