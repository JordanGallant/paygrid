/**
 * /dashboard auth gate.
 *
 * Two ways in (either grants access):
 *   1. ?key=<ADMIN_DASHBOARD_KEY>           — admin allowlist (handled in page.tsx — sets cookie + redirects)
 *   2. Cookie  aaas-dashboard-key           — admin cookie (set on a successful ?key= visit)
 *   3. Cookie  aaas-dashboard-supabase      — set by /api/dashboard/auth after a Supabase access_token is verified server-side
 *
 * Otherwise we render a tiny "checking access" shell whose client-side
 * SessionBridge tries to bridge a localStorage Supabase session into the
 * server-readable cookie. If neither path resolves, the bridge redirects to
 * /wallet to log in.
 *
 * This is a server-side check (cookies are Authorization), never client-only.
 */

import { cookies } from "next/headers";
import DashboardSessionBridge from "./SessionBridge";

export const dynamic = "force-dynamic";

const ADMIN_KEY = process.env.ADMIN_DASHBOARD_KEY || "";

export default async function DashboardLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  const c = await cookies();
  const cookieAdmin = c.get("aaas-dashboard-key")?.value || "";
  const cookieSupa = c.get("aaas-dashboard-supabase")?.value || "";

  const authed = (ADMIN_KEY && cookieAdmin === ADMIN_KEY) || !!cookieSupa;

  if (authed) {
    return <>{children}</>;
  }

  // No cookie gate yet. The bridge tries to upgrade a localStorage Supabase
  // session (set on /wallet) into a verified cookie via POST /api/dashboard/auth.
  // If that fails (or there's nothing in localStorage), it redirects to /wallet.
  // The page.tsx also handles ?key= upgrades server-side before this layout
  // makes its decision.
  return (
    <>
      <DashboardSessionBridge />
      <div className="dash-checking">
        <div className="dash-checking-inner">
          <span className="dash-pulse" aria-hidden />
          <span>checking access&hellip;</span>
        </div>
      </div>
    </>
  );
}
