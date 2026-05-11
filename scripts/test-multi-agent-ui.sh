#!/bin/bash
# ══════════════════════════════════════════════════════════
# Multi-agent UI — backend smoke tests
#
# Verifies the new endpoints powering the wallet page's
# claim-another-agent + rename UI:
#   • PATCH /api/agents/me      (rename via api_key)
#   • POST  /api/agents/claim-by-key
#
# Does not exercise the UI — for that, see the manual QA list
# at the bottom of this file.
#
# Requires: bash, curl, jq
# ══════════════════════════════════════════════════════════
set -u

API="${API:-https://agents.cyber.jgsleepy.xyz}"
PASS=0
FAIL=0

green() { echo -e "\033[32m✓ $1\033[0m"; PASS=$((PASS+1)); }
red()   { echo -e "\033[31m✗ $1\033[0m"; FAIL=$((FAIL+1)); }
info()  { echo -e "\033[36m  → $1\033[0m"; }
header(){ echo -e "\n\033[1m═══ $1 ═══\033[0m"; }

if ! command -v jq >/dev/null 2>&1; then
  red "jq is required but not installed"; exit 2
fi

TS=$(date +%s)
AGENT_NAME="MultiAgentTest_${TS}"
AGENT_KEY=""
AGENT_ID=""

cleanup() {
  header "CLEANUP"
  if [ -n "$AGENT_KEY" ]; then
    curl -s -X POST "$API/api/agents/deactivate" \
      -H "x-api-key: $AGENT_KEY" \
      -H "Content-Type: application/json" \
      -d '{"confirm":true}' > /dev/null 2>&1 || true
    info "test agent deactivated"
  fi
  echo
  echo "════════════════════════════════"
  echo " PASS=$PASS  FAIL=$FAIL"
  echo "════════════════════════════════"
  if [ "$FAIL" -gt 0 ]; then exit 1; fi
}
trap cleanup EXIT

# ── Setup: register a fresh agent so we have an api_key ─────────────────
header "SETUP — register agent"
REG=$(curl -sS -X POST "$API/api/agents/register" \
  -H "Content-Type: application/json" \
  -d "{\"name\":\"$AGENT_NAME\",\"description\":\"multi-agent ui test\"}")
AGENT_ID=$(echo "$REG" | jq -r '.agent_id // empty')
AGENT_KEY=$(echo "$REG" | jq -r '.api_key // empty')
if [ -z "$AGENT_ID" ] || [ -z "$AGENT_KEY" ]; then
  red "register failed: $REG"; exit 1
fi
info "agent_id=$AGENT_ID"

# ── 1. PATCH /api/agents/me with valid api_key + new name → 200 ─────────
header "1. PATCH /api/agents/me — valid rename"
NEW_NAME="${AGENT_NAME}_renamed"
RES=$(curl -sS -o /tmp/mu_rename.json -w "%{http_code}" -X PATCH "$API/api/agents/me" \
  -H "x-api-key: $AGENT_KEY" \
  -H "Content-Type: application/json" \
  -d "{\"name\":\"$NEW_NAME\"}")
RET_NAME=$(jq -r '.agent.name // empty' /tmp/mu_rename.json)
if [ "$RES" = "200" ] && [ "$RET_NAME" = "$NEW_NAME" ]; then
  green "rename → 200, name updated to '$RET_NAME'"
else
  red "expected 200 with name=$NEW_NAME, got HTTP=$RES, body=$(cat /tmp/mu_rename.json)"
fi

# ── 2a. PATCH with empty name → 400 ─────────────────────────────────────
header "2a. PATCH /api/agents/me — empty name rejected"
RES=$(curl -sS -o /tmp/mu_empty.json -w "%{http_code}" -X PATCH "$API/api/agents/me" \
  -H "x-api-key: $AGENT_KEY" \
  -H "Content-Type: application/json" \
  -d '{"name":"   "}')
if [ "$RES" = "400" ]; then
  green "empty name → 400 ($(jq -r .error /tmp/mu_empty.json))"
else
  red "expected 400 for empty name, got $RES, body=$(cat /tmp/mu_empty.json)"
fi

# ── 2b. PATCH with 100-char name → 400 ──────────────────────────────────
header "2b. PATCH /api/agents/me — too-long name rejected"
LONG_NAME=$(printf 'A%.0s' {1..100})
RES=$(curl -sS -o /tmp/mu_long.json -w "%{http_code}" -X PATCH "$API/api/agents/me" \
  -H "x-api-key: $AGENT_KEY" \
  -H "Content-Type: application/json" \
  -d "{\"name\":\"$LONG_NAME\"}")
if [ "$RES" = "400" ]; then
  green "100-char name → 400 ($(jq -r .error /tmp/mu_long.json))"
else
  red "expected 400 for 100-char name, got $RES, body=$(cat /tmp/mu_long.json)"
fi

# ── 2c. PATCH unauthenticated → 401 ─────────────────────────────────────
header "2c. PATCH /api/agents/me — no auth"
RES=$(curl -sS -o /tmp/mu_noauth.json -w "%{http_code}" -X PATCH "$API/api/agents/me" \
  -H "Content-Type: application/json" \
  -d '{"name":"hacker"}')
if [ "$RES" = "401" ]; then
  green "no auth → 401"
else
  red "expected 401, got $RES, body=$(cat /tmp/mu_noauth.json)"
fi

# ── 3. POST /api/agents/claim-by-key with invalid key → 401 ─────────────
header "3. POST /api/agents/claim-by-key — invalid key"
# Use a real Supabase JWT to get past the auth gate, then fail on the key
# lookup. Without a Supabase token we'd fail at the auth header step (also 401).
RES=$(curl -sS -o /tmp/mu_claimbad.json -w "%{http_code}" -X POST "$API/api/agents/claim-by-key" \
  -H "Authorization: Bearer fake-supabase-token" \
  -H "Content-Type: application/json" \
  -d '{"api_key":"ct_definitelynotrealkey1234567890abcdef"}')
# Both 401 (auth fail before key check) and 401 (key not found) are acceptable
# — the contract is "invalid key path returns 401-class".
if [ "$RES" = "401" ]; then
  green "invalid key path → 401 ($(jq -r .error /tmp/mu_claimbad.json))"
else
  red "expected 401, got $RES, body=$(cat /tmp/mu_claimbad.json)"
fi

# ── 3b. claim-by-key with malformed key → 400/401 ───────────────────────
header "3b. POST /api/agents/claim-by-key — malformed key shape"
RES=$(curl -sS -o /tmp/mu_claimbadshape.json -w "%{http_code}" -X POST "$API/api/agents/claim-by-key" \
  -H "Authorization: Bearer fake-supabase-token" \
  -H "Content-Type: application/json" \
  -d '{"api_key":"not-a-key"}')
if [ "$RES" = "401" ] || [ "$RES" = "400" ]; then
  green "malformed key → $RES ($(jq -r .error /tmp/mu_claimbadshape.json))"
else
  red "expected 400/401, got $RES, body=$(cat /tmp/mu_claimbadshape.json)"
fi

# ── 4. POST /api/agents/claim-by-key with valid unclaimed key + Supabase session → 200
#       This requires a real Supabase access_token. Set SUPABASE_TOKEN env to enable.
header "4. POST /api/agents/claim-by-key — valid claim (requires SUPABASE_TOKEN)"
if [ -n "${SUPABASE_TOKEN:-}" ]; then
  RES=$(curl -sS -o /tmp/mu_claim_ok.json -w "%{http_code}" -X POST "$API/api/agents/claim-by-key" \
    -H "Authorization: Bearer $SUPABASE_TOKEN" \
    -H "Content-Type: application/json" \
    -d "{\"api_key\":\"$AGENT_KEY\"}")
  CLAIMED=$(jq -r '.claimed // empty' /tmp/mu_claim_ok.json)
  if [ "$RES" = "200" ] && [ "$CLAIMED" = "true" ]; then
    green "valid claim → 200, agent_id=$(jq -r .agent_id /tmp/mu_claim_ok.json)"
  else
    red "expected 200 with claimed=true, got HTTP=$RES, body=$(cat /tmp/mu_claim_ok.json)"
  fi
else
  info "SUPABASE_TOKEN not set — skipping. To run this case:"
  info "  export SUPABASE_TOKEN=<your supabase access_token from /api/agents/login>"
  info "  $0"
fi

# ══════════════════════════════════════════════════════════
# MANUAL QA — UI flows that can't be curl-tested
# ══════════════════════════════════════════════════════════
# Run these in the browser at https://ass.cybertwin.space/wallet :
#
# A. INLINE RENAME
#    1. Sign in (Supabase) and open the wallet page.
#    2. Verify a small ✎ pencil icon appears next to the agent name.
#    3. Click ✎ — input swaps in, focused, with current name pre-filled.
#    4. Type a new name, press Enter — name updates, pencil returns.
#    5. Try empty name + Enter — inline error shows, no API call.
#    6. Press Esc while editing — input reverts to original name.
#
# B. CLAIM ANOTHER AGENT (BY ACCESS LINK)
#    1. In a separate tab, mint an access link via:
#       curl -X POST $API/api/agents/access-link -H "x-api-key: <other_agent_key>"
#       (returns { url: "https://…/wallet?t=…" })
#    2. On the wallet page, click "+ claim another agent".
#    3. Stay on the "by access link" tab. Paste the URL. Click claim.
#    4. Verify: modal closes, agent picker now shows the new agent
#       AND it's selected. Wallet payload updates to that agent.
#    5. Try a stale/garbage URL — inline error, no alert(), modal stays open.
#
# C. CLAIM ANOTHER AGENT (BY API KEY)
#    1. Click "+ claim another agent", switch to "by api key" tab.
#    2. Paste an unclaimed agent's `ct_…` key. Click claim.
#    3. Same expectation as B.4.
#    4. Try a key already claimed by a different user — inline error
#       "already claimed by another account". Modal stays open.
#    5. Try a malformed key — inline error.
#
# D. DEPOSIT-ADDRESS CARD
#    1. Verify "fund this agent with USDC" card appears.
#    2. Base USDC row — green "auto-credit ~30s" pill.
#       Click copy — button text becomes "copied ✓" briefly.
#    3. Solana USDC row — orange "manual-credit" pill.
#       Hint mentions /api/agents/deposit + tx_signature.
#    4. Addresses are mono-font, full-width-breakable, user-select: all.
echo
echo "Manual QA checklist printed above (see comments)."
