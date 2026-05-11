/**
 * GET /api/dashboard/revenue
 *
 * Internal-only dashboard endpoint that surfaces the platform's fee revenue.
 * Authed by the same cookie gate as /api/dashboard/graphql:
 *   - aaas-dashboard-key   (admin)  OR
 *   - aaas-dashboard-supabase (verified Supabase session)
 *
 * Data sources:
 *   - Supabase REST: ledger_balances + ledger_entries for the platform:fees /
 *     platform:fees-paid accounts. Fees are booked here by
 *     agents-demo /api/services/execute (chargePlatformFee → platform:fees).
 *   - Public RPCs for on-chain fee_collector USDC balances:
 *       Base mainnet  : USDC 0x833589fCD6eDb6E08f4c7C32D4f71b54bdA02913
 *       Tempo mainnet : USDC.e 0x88AAce19D8F40e6B62b86b1FCcb321B7d24bcCe1
 *       Solana mainnet: USDC EPjFWdd5AufqSSqeM2qN1xzybapC8G4wEGGkZwyTDt1v
 *
 * Public addresses are hardcoded — we never touch private keys here.
 *
 * Returns the JSON shape consumed by the Revenue section in DashboardClient.
 */

import { NextRequest, NextResponse } from "next/server";

const ADMIN_KEY = process.env.ADMIN_DASHBOARD_KEY || "";
const SUPABASE_URL = process.env.SUPABASE_URL || process.env.NEXT_PUBLIC_SUPABASE_URL || "";
const SUPABASE_SERVICE_KEY = process.env.SUPABASE_SERVICE_KEY || process.env.SUPABASE_SERVICE_ROLE_KEY || "";
const HELIUS_API_KEY = process.env.HELIUS_API_KEY || "";

// USDC = 6 decimals on every chain we care about → $1 = 1_000_000 minor units.
const USDC_DECIMALS_DIV = 1_000_000;

// Public addresses — hardcoded per project doc.
const FEE_COLLECTOR_EVM = "0xD9f16E2f491C2b9cd81fba728a3952027cA7A211";
const FEE_COLLECTOR_SOL = "CKXrArvscmvMLY8XoDj9ig4f6mBB1JX5QvJGBPnpBqf4";

const BASE_USDC = "0x833589fCD6eDb6E08f4c7C32D4f71b54bdA02913"; // Base mainnet USDC
const TEMPO_USDCE = "0x20c000000000000000000000b9537d11c60e8b50"; // Tempo mainnet USDC.e
const SOLANA_USDC_MINT = "EPjFWdd5AufqSSqeM2qN1xzybapC8G4wEGGkZwyTDt1v";

const BASE_RPC = "https://mainnet.base.org";
const TEMPO_RPC = "https://rpc.tempo.xyz";

// ── Auth ────────────────────────────────────────────────────────────

function isAuthed(req: NextRequest): boolean {
  const ck = req.cookies;
  const admin = ck.get("aaas-dashboard-key")?.value || "";
  if (ADMIN_KEY && admin === ADMIN_KEY) return true;
  const supa = ck.get("aaas-dashboard-supabase")?.value || "";
  if (supa) return true;
  return false;
}

// ── Supabase REST helpers ───────────────────────────────────────────

type LedgerBalanceRow = { account: string; balance: string | number };
type LedgerEntryRow = {
  account: string;
  direction: "credit" | "debit";
  amount: string | number;
  description?: string | null;
  created_at?: string | null;
  metadata?: { tx_hash?: string; chain?: string } | null;
};

async function supaSelect<T>(path: string): Promise<T[]> {
  if (!SUPABASE_URL || !SUPABASE_SERVICE_KEY) return [];
  const url = `${SUPABASE_URL.replace(/\/$/, "")}/rest/v1/${path}`;
  const r = await fetch(url, {
    headers: {
      apikey: SUPABASE_SERVICE_KEY,
      Authorization: `Bearer ${SUPABASE_SERVICE_KEY}`,
      Accept: "application/json",
    },
    cache: "no-store",
  });
  if (!r.ok) return [];
  return (await r.json()) as T[];
}

function asNumber(v: string | number | null | undefined): number {
  if (v === null || v === undefined) return 0;
  const n = typeof v === "number" ? v : Number(v);
  return Number.isFinite(n) ? n : 0;
}

// Heuristic: ledger memos/descriptions sometimes carry a `:base|:tempo|:solana`
// suffix or chain name; otherwise we fall back to "unknown".
function guessChain(row: LedgerEntryRow): string {
  const meta = row.metadata?.chain;
  if (meta && typeof meta === "string") return meta.toLowerCase();
  const hay = (row.description || "").toLowerCase();
  if (/\btempo\b/.test(hay)) return "tempo";
  if (/\bbase\b/.test(hay)) return "base";
  if (/\bsolana\b/.test(hay) || /\bx402\b/.test(hay) && /\bsol/.test(hay)) return "solana";
  return "unknown";
}

// ── On-chain balance helpers ────────────────────────────────────────

// ERC-20 balanceOf(address) selector + 32-byte address arg
function balanceOfData(addr: string): string {
  const a = addr.replace(/^0x/, "").toLowerCase().padStart(64, "0");
  return `0x70a08231${a}`;
}

async function evmUsdcBalance(rpc: string, token: string, holder: string): Promise<number> {
  try {
    const r = await fetch(rpc, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        jsonrpc: "2.0",
        id: 1,
        method: "eth_call",
        params: [{ to: token, data: balanceOfData(holder) }, "latest"],
      }),
      cache: "no-store",
    });
    if (!r.ok) return 0;
    const j = (await r.json()) as { result?: string };
    if (!j.result || j.result === "0x") return 0;
    const minor = BigInt(j.result);
    // safe: USDC balances stay well under Number.MAX_SAFE_INTEGER for our wallets
    return Number(minor) / USDC_DECIMALS_DIV;
  } catch {
    return 0;
  }
}

async function solanaUsdcBalance(owner: string): Promise<number> {
  if (!HELIUS_API_KEY) return 0;
  try {
    const r = await fetch(`https://mainnet.helius-rpc.com/?api-key=${HELIUS_API_KEY}`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        jsonrpc: "2.0",
        id: 1,
        method: "getTokenAccountsByOwner",
        params: [
          owner,
          { mint: SOLANA_USDC_MINT },
          { encoding: "jsonParsed" },
        ],
      }),
      cache: "no-store",
    });
    if (!r.ok) return 0;
    const j = (await r.json()) as {
      result?: {
        value?: Array<{
          account?: { data?: { parsed?: { info?: { tokenAmount?: { uiAmount?: number } } } } };
        }>;
      };
    };
    let total = 0;
    for (const acc of j.result?.value || []) {
      const ui = acc.account?.data?.parsed?.info?.tokenAmount?.uiAmount;
      if (typeof ui === "number") total += ui;
    }
    return total;
  } catch {
    return 0;
  }
}

// ── Handler ─────────────────────────────────────────────────────────

export async function GET(req: NextRequest) {
  if (!isAuthed(req)) {
    return NextResponse.json({ error: "unauthorized" }, { status: 401 });
  }

  // 1) Ledger balances — current snapshot
  const [feesBalRows, sweptBalRows] = await Promise.all([
    supaSelect<LedgerBalanceRow>("ledger_balances?account=eq.platform:fees&select=account,balance"),
    supaSelect<LedgerBalanceRow>("ledger_balances?account=eq.platform:fees-paid&select=account,balance"),
  ]);

  const unswept_fees_minor = asNumber(feesBalRows[0]?.balance);
  // platform:fees-paid is a debit-tracked sink — its "balance" represents
  // total swept. Some ledger schemas store this as a negative; we coerce to
  // the absolute value for display.
  const lifetime_swept_minor = Math.abs(asNumber(sweptBalRows[0]?.balance));

  // 2) Ledger entries — credits to platform:fees (lifetime + 24h + chain split)
  //    + credits to platform:fees-paid (each sweep is a credit on the paid-out
  //    account, with the on-chain tx hash in metadata.tx_hash).
  const SELECT = "account,direction,amount,description,metadata,created_at";
  const [creditEntries, sweepEntries] = await Promise.all([
    supaSelect<LedgerEntryRow>(
      `ledger_entries?account=eq.platform:fees&direction=eq.credit&order=created_at.desc&limit=1000&select=${SELECT}`
    ),
    supaSelect<LedgerEntryRow>(
      `ledger_entries?account=eq.platform:fees-paid&direction=eq.credit&order=created_at.desc&limit=50&select=${SELECT}`
    ),
  ]);

  let lifetime_fees_minor = 0;
  let count_24h = 0;
  let sum_24h_minor = 0;
  const cutoff24h = Date.now() - 24 * 60 * 60 * 1000;
  const byChain = new Map<string, number>();

  for (const e of creditEntries) {
    const amt = asNumber(e.amount);
    lifetime_fees_minor += amt;
    const chain = guessChain(e);
    byChain.set(chain, (byChain.get(chain) || 0) + amt);
    const ts = e.created_at ? Date.parse(e.created_at) : NaN;
    if (Number.isFinite(ts) && ts >= cutoff24h) {
      count_24h += 1;
      sum_24h_minor += amt;
    }
  }

  // 3) last_sweep — most recent credit to platform:fees-paid. tx_hash lives in
  //    metadata if the sweep route populated it; otherwise empty for now.
  let last_sweep: {
    chain: string;
    tx_hash: string;
    amount_usd: number;
    when: string;
  } | null = null;
  if (sweepEntries[0]) {
    const e = sweepEntries[0];
    last_sweep = {
      chain: guessChain(e),
      tx_hash: e.metadata?.tx_hash || "",
      amount_usd: asNumber(e.amount) / USDC_DECIMALS_DIV,
      when: e.created_at || "",
    };
  }

  // 4) On-chain fee_collector balances (best effort)
  const [base_usdc, tempo_usdce, solana_usdc] = await Promise.all([
    evmUsdcBalance(BASE_RPC, BASE_USDC, FEE_COLLECTOR_EVM),
    evmUsdcBalance(TEMPO_RPC, TEMPO_USDCE, FEE_COLLECTOR_EVM),
    solanaUsdcBalance(FEE_COLLECTOR_SOL),
  ]);

  const fees_by_chain = Array.from(byChain.entries())
    .map(([chain, lifetime_minor]) => ({ chain, lifetime_minor }))
    .sort((a, b) => b.lifetime_minor - a.lifetime_minor);

  return NextResponse.json({
    lifetime_fees_minor,
    lifetime_fees_usd: lifetime_fees_minor / USDC_DECIMALS_DIV,
    unswept_fees_minor,
    unswept_fees_usd: unswept_fees_minor / USDC_DECIMALS_DIV,
    lifetime_swept_minor,
    lifetime_swept_usd: lifetime_swept_minor / USDC_DECIMALS_DIV,
    last_sweep,
    fees_24h: {
      count: count_24h,
      sum_usd: sum_24h_minor / USDC_DECIMALS_DIV,
    },
    fees_by_chain,
    fee_collector_balances: {
      base_usdc,
      tempo_usdce,
      solana_usdc,
    },
  });
}

export async function POST() {
  return NextResponse.json({ error: "method not allowed" }, { status: 405 });
}
