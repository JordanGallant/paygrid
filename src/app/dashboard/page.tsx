/**
 * /dashboard — internal $ASS token + staking analytics.
 *
 * Server component. Authenticated by middleware (?key= upgrade) and
 * /dashboard/layout.tsx (cookie gate).
 *
 * Data is fetched client-side via /api/dashboard/graphql every 30s.
 */

import DashboardClient from "./DashboardClient";

export const dynamic = "force-dynamic";

export default function DashboardPage() {
  return <DashboardClient />;
}
