/**
 * POST /api/dashboard/auth
 *
 * Verifies a Supabase access_token (Authorization: Bearer …) by calling the
 * agents-demo backend. On success, sets an HttpOnly cookie that the dashboard
 * server layout uses as its gate.
 *
 * The token is NEVER stored — we only stash a session marker hash so that the
 * cookie itself doesn't leak the JWT. Re-verification happens implicitly on
 * cookie expiry.
 */

import { NextRequest, NextResponse } from "next/server";
import crypto from "crypto";

const AGENTS_API_URL = process.env.AGENTS_API_URL || "https://agents.cyber.jgsleepy.xyz";

export async function POST(req: NextRequest) {
  const auth = req.headers.get("authorization") || "";
  const m = /^Bearer\s+(.+)$/i.exec(auth);
  if (!m) {
    return NextResponse.json({ error: "missing bearer token" }, { status: 401 });
  }
  const token = m[1];

  // Verify against agents-demo /api/agents/owned (cheap GET that requires
  // a valid Supabase access_token). 401 = bad token.
  let upstreamOk = false;
  try {
    const r = await fetch(`${AGENTS_API_URL}/api/agents/owned`, {
      method: "GET",
      headers: { Authorization: `Bearer ${token}` },
      cache: "no-store",
    });
    upstreamOk = r.ok;
  } catch {
    return NextResponse.json({ error: "upstream unreachable" }, { status: 502 });
  }

  if (!upstreamOk) {
    return NextResponse.json({ error: "invalid token" }, { status: 401 });
  }

  // Don't store the JWT in the cookie. Stash a hash so we can rotate without
  // re-issuing access. (Server layout only checks presence/non-empty.)
  const hash = crypto.createHash("sha256").update(token).digest("hex").slice(0, 32);

  const res = NextResponse.json({ ok: true });
  res.cookies.set("aaas-dashboard-supabase", hash, {
    httpOnly: true,
    secure: true,
    sameSite: "lax",
    maxAge: 60 * 60, // 1 hour
    path: "/",
  });
  return res;
}
