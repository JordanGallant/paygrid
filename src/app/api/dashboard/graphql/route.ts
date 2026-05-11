/**
 * POST /api/dashboard/graphql
 *
 * Forwards GraphQL queries to the local Hasura instance the Paygrid HyperIndex
 * exposes (http://localhost:8080/v1/graphql). Authenticated by the same cookie
 * gate as /dashboard — if the caller doesn't have aaas-dashboard-key (admin)
 * or aaas-dashboard-supabase (verified Supabase) cookie, we return 401.
 *
 * This keeps Hasura private. Without this proxy you'd have to expose port 8080
 * publicly, which leaks admin metadata fields and sync state.
 */

import { NextRequest, NextResponse } from "next/server";

const HASURA_URL = process.env.HASURA_GRAPHQL_URL || "http://localhost:8080/v1/graphql";
const ADMIN_KEY = process.env.ADMIN_DASHBOARD_KEY || "";

function isAuthed(req: NextRequest): boolean {
  const ck = req.cookies;
  const admin = ck.get("aaas-dashboard-key")?.value || "";
  if (ADMIN_KEY && admin === ADMIN_KEY) return true;
  const supa = ck.get("aaas-dashboard-supabase")?.value || "";
  if (supa) return true;
  return false;
}

export async function POST(req: NextRequest) {
  if (!isAuthed(req)) {
    return NextResponse.json({ error: "unauthorized" }, { status: 401 });
  }

  let body: unknown;
  try {
    body = await req.json();
  } catch {
    return NextResponse.json({ error: "invalid json" }, { status: 400 });
  }

  // Only forward `query` + `variables` + `operationName`. Reject
  // arbitrary headers — Hasura admin secret isn't propagated.
  const safeBody =
    typeof body === "object" && body !== null
      ? {
          query: (body as Record<string, unknown>).query,
          variables: (body as Record<string, unknown>).variables ?? {},
          operationName: (body as Record<string, unknown>).operationName,
        }
      : null;
  if (!safeBody || typeof safeBody.query !== "string") {
    return NextResponse.json({ error: "missing query" }, { status: 400 });
  }

  try {
    const upstream = await fetch(HASURA_URL, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(safeBody),
      cache: "no-store",
    });
    const text = await upstream.text();
    return new NextResponse(text, {
      status: upstream.status,
      headers: { "Content-Type": "application/json" },
    });
  } catch (e) {
    return NextResponse.json(
      { error: "upstream error", detail: e instanceof Error ? e.message : String(e) },
      { status: 502 }
    );
  }
}

// Reject GET / etc explicitly so misuse 405s instead of leaking a default route.
export async function GET() {
  return NextResponse.json({ error: "method not allowed" }, { status: 405 });
}
