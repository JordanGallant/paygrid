/**
 * Edge middleware: handles ?key= upgrade for /dashboard.
 *
 * If the request to /dashboard (or any /dashboard subpath) contains a ?key=
 * query parameter that matches ADMIN_DASHBOARD_KEY, set the admin cookie and
 * redirect to the same path without the query. The server layout then reads
 * the cookie and lets the request through.
 *
 * This is the only thing the middleware does — auth checks remain in the
 * layout (which can fall back to the SessionBridge for Supabase users).
 */

import { NextResponse } from "next/server";
import type { NextRequest } from "next/server";

const ADMIN_KEY = process.env.ADMIN_DASHBOARD_KEY || "";

export function middleware(req: NextRequest) {
  const { pathname, searchParams, origin } = req.nextUrl;
  if (!pathname.startsWith("/dashboard")) {
    return NextResponse.next();
  }
  const key = searchParams.get("key");
  if (key && ADMIN_KEY && key === ADMIN_KEY) {
    const url = new URL(pathname, origin);
    // strip ?key= but preserve any other params
    for (const [k, v] of searchParams.entries()) {
      if (k !== "key") url.searchParams.set(k, v);
    }
    const res = NextResponse.redirect(url);
    res.cookies.set("aaas-dashboard-key", ADMIN_KEY, {
      httpOnly: true,
      secure: true,
      sameSite: "lax",
      maxAge: 60 * 60 * 24 * 30, // 30 days
      path: "/",
    });
    return res;
  }
  return NextResponse.next();
}

export const config = {
  matcher: ["/dashboard/:path*"],
};
