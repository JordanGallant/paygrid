#!/usr/bin/env bash
# /dashboard gating + GraphQL proxy verification.
#
# Tests the public surface of the internal dashboard route:
#   1. Direct hit to /dashboard with no auth must NOT render data
#      (must redirect to /wallet via the SessionBridge — server returns
#       the "checking access" shell).
#   2. /api/dashboard/graphql with no auth must return 401.
#   3. /api/dashboard/auth with no Authorization must return 401.
#   4. /api/dashboard/graphql with the admin key cookie returns 200 and data.
#   5. ?key= on /dashboard sets the admin cookie and reaches the dashboard.
#
# Usage:  bash scripts/test-dashboard.sh [BASE_URL]
#         defaults to http://localhost:3005

set -euo pipefail
BASE="${1:-http://localhost:3005}"

# Read the admin key from .env.local (the secret never touches argv).
ADMIN_KEY=""
if [[ -f .env.local ]]; then
  ADMIN_KEY="$(grep -E '^ADMIN_DASHBOARD_KEY=' .env.local | head -1 | cut -d= -f2- | tr -d '"' || true)"
fi
if [[ -z "${ADMIN_KEY}" ]]; then
  echo "FAIL: ADMIN_DASHBOARD_KEY not found in .env.local" >&2
  exit 2
fi

pass() { printf "  PASS  %s\n" "$1"; }
fail() { printf "  FAIL  %s\n" "$1"; exit 1; }

echo "1. /api/dashboard/graphql with no auth → 401"
status=$(curl -sS -o /dev/null -w '%{http_code}' \
  -X POST "${BASE}/api/dashboard/graphql" \
  -H 'Content-Type: application/json' \
  -d '{"query":"{ __schema { queryType { name } } }"}')
[[ "${status}" == "401" ]] && pass "got 401" || fail "expected 401, got ${status}"

echo "2. /api/dashboard/graphql GET → 405"
status=$(curl -sS -o /dev/null -w '%{http_code}' "${BASE}/api/dashboard/graphql")
[[ "${status}" == "405" ]] && pass "got 405" || fail "expected 405, got ${status}"

echo "3. /api/dashboard/auth with no Authorization → 401"
status=$(curl -sS -o /dev/null -w '%{http_code}' \
  -X POST "${BASE}/api/dashboard/auth" \
  -H 'Content-Type: application/json' -d '{}')
[[ "${status}" == "401" ]] && pass "got 401" || fail "expected 401, got ${status}"

echo "4. /dashboard with no auth → 200 (renders 'checking access' shell)"
body=$(curl -sS "${BASE}/dashboard")
echo "${body}" | grep -q "checking access" && pass "shell rendered" || fail "expected 'checking access' shell"
echo "${body}" | grep -qE 'top 10 holders|top 10 stakers' && fail "data exposed without auth" || pass "no data leaked"

echo "5. ?key=<admin> on /dashboard → 307 redirect with cookie set"
hdr=$(curl -sS -o /dev/null -D - "${BASE}/dashboard?key=${ADMIN_KEY}")
echo "${hdr}" | grep -qiE '^location: .*dashboard' && pass "redirected" || fail "no redirect"
echo "${hdr}" | grep -qi 'set-cookie:.*aaas-dashboard-key=' && pass "cookie issued" || fail "no cookie"

echo "6. authed /api/dashboard/graphql via admin cookie → 200 with data"
status=$(curl -sS -o /tmp/dash-resp.json -w '%{http_code}' \
  -X POST "${BASE}/api/dashboard/graphql" \
  -H 'Content-Type: application/json' \
  -H "Cookie: aaas-dashboard-key=${ADMIN_KEY}" \
  -d '{"query":"{ StakingGlobal { id total_supply } }"}')
[[ "${status}" == "200" ]] || fail "expected 200, got ${status}"
grep -q '"data"' /tmp/dash-resp.json && pass "graphql returned data envelope" || fail "no data envelope"

echo "7. /dashboard with admin cookie → 200 with dashboard headings"
body=$(curl -sS -H "Cookie: aaas-dashboard-key=${ADMIN_KEY}" "${BASE}/dashboard")
echo "${body}" | grep -qE 'top 10 holders' && pass "dashboard rendered" || fail "no dashboard content"

echo
echo "All tests passed."
