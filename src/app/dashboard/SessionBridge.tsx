"use client";

import { useEffect } from "react";

/**
 * If there's a Supabase session in localStorage (set by /wallet), POST it to
 * /api/dashboard/auth which verifies it against the agents-demo backend and
 * sets a HttpOnly server-readable cookie. Then refresh.
 *
 * If neither localStorage nor cookie resolves to a valid session, redirect to
 * /wallet to log in.
 */
export default function DashboardSessionBridge() {
  useEffect(() => {
    let cancelled = false;
    (async () => {
      try {
        const raw = localStorage.getItem("aaas-supabase");
        if (!raw) {
          // No localStorage session and we got here, so no cookie either —
          // bounce to /wallet to log in.
          window.location.replace("/wallet");
          return;
        }
        const parsed = JSON.parse(raw) as { access_token?: string; expires_at?: number };
        if (!parsed?.access_token) {
          window.location.replace("/wallet");
          return;
        }
        // Optional client-side expiry guard (server still re-verifies).
        if (parsed.expires_at && parsed.expires_at * 1000 < Date.now()) {
          window.location.replace("/wallet");
          return;
        }
        const res = await fetch("/api/dashboard/auth", {
          method: "POST",
          headers: {
            "Content-Type": "application/json",
            Authorization: `Bearer ${parsed.access_token}`,
          },
          body: JSON.stringify({}),
        });
        if (cancelled) return;
        if (res.ok) {
          // Cookie set — reload so the server layout sees it.
          window.location.reload();
        } else {
          window.location.replace("/wallet");
        }
      } catch {
        if (!cancelled) window.location.replace("/wallet");
      }
    })();
    return () => {
      cancelled = true;
    };
  }, []);

  return null;
}
