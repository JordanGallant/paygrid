"use client";

/**
 * Dashboard UI — fetches data from /api/dashboard/graphql every 30s.
 * Section layout:
 *   0. Revenue                  (fee revenue: lifetime/unswept/swept + on-chain collector balances)
 *   1. $ASS token overview      (supply, holders, 24h transfers, top 10 holders)
 *   2. Staking overview         (total staked, stakers, reward rate, period finish)
 *   3. Top stakers              (top 10 by current_balance)
 *   4. Recent activity feed     (last 20 stake/withdraw/reward events)
 */

import { useCallback, useEffect, useMemo, useRef, useState } from "react";

const REFRESH_MS = 30_000;
const ASS_TOTAL_SUPPLY = 1_000_000_000n; // 1B fixed supply, no decimals applied here
const ASS_TOTAL_SUPPLY_RAW = ASS_TOTAL_SUPPLY * 10n ** 18n;

// ── Formatters ───────────────────────────────────────────────────────

function fmtAss(raw: bigint | string): string {
  const v = typeof raw === "string" ? BigInt(raw) : raw;
  const whole = v / 10n ** 18n;
  const frac = v % 10n ** 18n;
  if (whole >= 10_000n) {
    return numberWithCommas(whole.toString());
  }
  // 2 decimals
  const fracStr = frac.toString().padStart(18, "0").slice(0, 2);
  return `${numberWithCommas(whole.toString())}.${fracStr}`;
}

function fmtUsdc(raw: bigint | string): string {
  const v = typeof raw === "string" ? BigInt(raw) : raw;
  const whole = v / 1_000_000n;
  const frac = v % 1_000_000n;
  const fracStr = frac.toString().padStart(6, "0").slice(0, 2);
  return `$${numberWithCommas(whole.toString())}.${fracStr}`;
}

function numberWithCommas(s: string): string {
  return s.replace(/\B(?=(\d{3})+(?!\d))/g, ",");
}

function truncAddr(addr: string): string {
  if (!addr || addr.length < 14) return addr || "";
  return `${addr.slice(0, 8)}…${addr.slice(-4)}`;
}

function pctOfSupply(balance: bigint): string {
  // basis points × 10000 for precision then divide
  const bp = (balance * 10000n) / ASS_TOTAL_SUPPLY_RAW;
  const whole = bp / 100n;
  const frac = bp % 100n;
  return `${whole.toString()}.${frac.toString().padStart(2, "0")}%`;
}

function timeAgo(unixSec: number): string {
  const now = Math.floor(Date.now() / 1000);
  const diff = Math.max(0, now - unixSec);
  if (diff < 60) return `${diff}s ago`;
  if (diff < 3600) return `${Math.floor(diff / 60)}m ago`;
  if (diff < 86400) return `${Math.floor(diff / 3600)}h ago`;
  return `${Math.floor(diff / 86400)}d ago`;
}

function unixToDate(unixSec: number): string {
  if (!unixSec) return "—";
  return new Date(unixSec * 1000).toLocaleString(undefined, {
    year: "numeric",
    month: "short",
    day: "2-digit",
    hour: "2-digit",
    minute: "2-digit",
  });
}

function periodCountdown(unixSec: number): string {
  if (!unixSec) return "—";
  const now = Math.floor(Date.now() / 1000);
  const diff = unixSec - now;
  if (diff <= 0) return "ended";
  const d = Math.floor(diff / 86400);
  const h = Math.floor((diff % 86400) / 3600);
  const m = Math.floor((diff % 3600) / 60);
  if (d > 0) return `${d}d ${h}h`;
  if (h > 0) return `${h}h ${m}m`;
  return `${m}m`;
}

// per-second USDC reward rate → per-day USDC. reward_rate is in USDC minor (6 decimals) per second.
function rewardPerDayUsdc(rate: bigint): string {
  const perDay = rate * 86400n;
  return fmtUsdc(perDay);
}

// ── GraphQL types ────────────────────────────────────────────────────

type AssHolderRow = { id: string; balance: string; balance_ass: string };
type AssTransferRow = {
  id: string;
  tx_hash: string;
  from: string;
  to: string;
  value: string;
  timestamp: number;
};
type StakerRow = {
  id: string;
  current_balance: string;
  total_rewards_claimed: string;
  total_staked: string;
  total_withdrawn: string;
};
type StakeEventRow = {
  id: string;
  kind: string; // "stake" | "withdraw"
  user: string;
  amount: string;
  amount_ass: string;
  timestamp: number;
};
type RewardClaimRow = {
  id: string;
  user: string;
  amount: string;
  amount_usdc: string;
  timestamp: number;
};
type StakingGlobalRow = {
  id: string;
  total_supply: string;
  total_stakers: number;
  total_rewards_distributed: string;
  current_reward_rate: string;
  current_period_finish: number;
  last_update_block: number;
};

type DashboardData = {
  totalHolders: number;
  topHolders: AssHolderRow[];
  recentTransfers: AssTransferRow[];
  transfers24h: { count: number; volumeRaw: bigint };
  stakingGlobal: StakingGlobalRow | null;
  totalStakers: number;
  topStakers: StakerRow[];
  recentStakes: StakeEventRow[];
  recentClaims: RewardClaimRow[];
};

// Envio's Hasura doesn't expose _aggregate functions on entity types, so we
// fetch full sets (capped at 1000) for counts. For the ASS holder + staker
// universe (token-scoped) this is a small bound. If holders ever exceed 1000
// we'll need to paginate or add a cached counter entity.
const QUERY = `
  query DashboardSnapshot($since: Int!) {
    all_holders: AssHolder(
      where: { balance: { _gt: "0" } }
      limit: 1000
    ) {
      id
      balance
    }
    top_holders: AssHolder(
      where: { balance: { _gt: "0" } }
      order_by: { balance: desc }
      limit: 10
    ) {
      id
      balance
      balance_ass
    }
    transfers_24h: AssTransfer(
      where: { timestamp: { _gte: $since } }
      limit: 1000
    ) {
      id
      value
    }
    staking_global: StakingGlobal(where: { id: { _eq: "singleton" } }) {
      id
      total_supply
      total_stakers
      total_rewards_distributed
      current_reward_rate
      current_period_finish
      last_update_block
    }
    all_stakers: Staker(
      where: { current_balance: { _gt: "0" } }
      limit: 1000
    ) {
      id
    }
    top_stakers: Staker(
      where: { current_balance: { _gt: "0" } }
      order_by: { current_balance: desc }
      limit: 10
    ) {
      id
      current_balance
      total_rewards_claimed
      total_staked
      total_withdrawn
    }
    recent_stakes: StakeEvent(
      order_by: { timestamp: desc }
      limit: 20
    ) {
      id
      kind
      user
      amount
      amount_ass
      timestamp
    }
    recent_claims: RewardClaim(
      order_by: { timestamp: desc }
      limit: 20
    ) {
      id
      user
      amount
      amount_usdc
      timestamp
    }
  }
`;

async function fetchDashboard(): Promise<DashboardData> {
  const since = Math.floor(Date.now() / 1000) - 86400;
  const r = await fetch("/api/dashboard/graphql", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ query: QUERY, variables: { since } }),
    cache: "no-store",
  });
  if (!r.ok) throw new Error(`graphql proxy ${r.status}`);
  const json = (await r.json()) as { data?: Record<string, unknown>; errors?: unknown };
  if (json.errors) throw new Error("graphql errors: " + JSON.stringify(json.errors).slice(0, 200));
  const d = (json.data || {}) as Record<string, unknown>;

  const transfers24hRows = (d.transfers_24h as Array<{ value: string }>) || [];
  let volumeRaw = 0n;
  for (const t of transfers24hRows) {
    try {
      volumeRaw += BigInt(t.value);
    } catch { /* ignore */ }
  }

  return {
    totalHolders: ((d.all_holders as unknown[]) || []).length,
    topHolders: ((d.top_holders as AssHolderRow[]) || []),
    recentTransfers: [],
    transfers24h: {
      count: transfers24hRows.length,
      volumeRaw,
    },
    stakingGlobal: ((d.staking_global as StakingGlobalRow[]) || [])[0] || null,
    totalStakers: ((d.all_stakers as unknown[]) || []).length,
    topStakers: ((d.top_stakers as StakerRow[]) || []),
    recentStakes: ((d.recent_stakes as StakeEventRow[]) || []),
    recentClaims: ((d.recent_claims as RewardClaimRow[]) || []),
  };
}

// ── Revenue ──────────────────────────────────────────────────────────

type RevenueData = {
  lifetime_fees_minor: number;
  lifetime_fees_usd: number;
  unswept_fees_minor: number;
  unswept_fees_usd: number;
  lifetime_swept_minor: number;
  lifetime_swept_usd: number;
  last_sweep: { chain: string; tx_hash: string; amount_usd: number; when: string } | null;
  fees_24h: { count: number; sum_usd: number };
  fees_by_chain: { chain: string; lifetime_minor: number }[];
  fee_collector_balances: {
    base_usdc: number;
    tempo_usdce: number;
    solana_usdc: number;
  };
};

async function fetchRevenue(): Promise<RevenueData> {
  const r = await fetch("/api/dashboard/revenue", { cache: "no-store" });
  if (!r.ok) throw new Error(`revenue ${r.status}`);
  return (await r.json()) as RevenueData;
}

// fee_collector wallet (same EVM addr on Base + Tempo, separate Solana addr)
const FEE_COLLECTOR_EVM_ADDR = "0xD9f16E2f491C2b9cd81fba728a3952027cA7A211";
const FEE_COLLECTOR_SOL_ADDR = "CKXrArvscmvMLY8XoDj9ig4f6mBB1JX5QvJGBPnpBqf4";

function fmtUsd(n: number): string {
  if (!Number.isFinite(n)) return "—";
  const sign = n < 0 ? "-" : "";
  const abs = Math.abs(n);
  return `${sign}$${numberWithCommas(abs.toFixed(2))}`;
}

function hoursAgo(iso: string): string {
  if (!iso) return "—";
  const t = Date.parse(iso);
  if (!Number.isFinite(t)) return "—";
  const diffMs = Date.now() - t;
  if (diffMs < 0) return "just now";
  const h = diffMs / (60 * 60 * 1000);
  if (h < 1) return `${Math.max(1, Math.round(diffMs / 60000))}m ago`;
  if (h < 48) return `${h.toFixed(1)}h ago`;
  return `${Math.floor(h / 24)}d ago`;
}

// ── Component ────────────────────────────────────────────────────────

export default function DashboardClient() {
  const [data, setData] = useState<DashboardData | null>(null);
  const [revenue, setRevenue] = useState<RevenueData | null>(null);
  const [loadedAt, setLoadedAt] = useState<number | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [revenueError, setRevenueError] = useState<string | null>(null);
  const tickRef = useRef<NodeJS.Timeout | null>(null);

  const load = useCallback(async () => {
    // Run in parallel — revenue and graphql are independent.
    const [graphRes, revRes] = await Promise.allSettled([fetchDashboard(), fetchRevenue()]);
    if (graphRes.status === "fulfilled") {
      setData(graphRes.value);
      setError(null);
    } else {
      setError(graphRes.reason instanceof Error ? graphRes.reason.message : String(graphRes.reason));
    }
    if (revRes.status === "fulfilled") {
      setRevenue(revRes.value);
      setRevenueError(null);
    } else {
      setRevenueError(revRes.reason instanceof Error ? revRes.reason.message : String(revRes.reason));
    }
    setLoadedAt(Date.now());
  }, []);

  useEffect(() => {
    load();
    tickRef.current = setInterval(load, REFRESH_MS);
    return () => {
      if (tickRef.current) clearInterval(tickRef.current);
    };
  }, [load]);

  const recentFeed = useMemo(() => {
    if (!data) return [];
    type FeedItem = { id: string; ts: number; user: string; action: string; amount: string };
    const items: FeedItem[] = [];
    for (const s of data.recentStakes) {
      items.push({
        id: `s-${s.id}`,
        ts: s.timestamp,
        user: s.user,
        action: s.kind === "stake" ? "staked" : "withdrew",
        amount: `${fmtAss(s.amount)} $ASS`,
      });
    }
    for (const c of data.recentClaims) {
      items.push({
        id: `c-${c.id}`,
        ts: c.timestamp,
        user: c.user,
        action: "claimed",
        amount: fmtUsdc(c.amount),
      });
    }
    items.sort((a, b) => b.ts - a.ts);
    return items.slice(0, 20);
  }, [data]);

  return (
    <div className="dash-page">
      <DashStyles />
      <header className="dash-hdr">
        <a className="dash-brand" href="/">
          <span className="dash-mark" aria-hidden>
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img src="/logo-invader-dark.png" alt="" />
          </span>
          <span className="dash-name">paygrid · dashboard</span>
        </a>
        <div className="dash-meta">
          <span className={`dash-live ${error ? "dash-live-err" : ""}`}>
            <span className="dash-pulse" aria-hidden />
            {error ? "stale" : "live"}
          </span>
          <span className="dash-meta-text">
            {loadedAt ? `updated ${timeAgo(Math.floor(loadedAt / 1000))}` : "loading…"}
          </span>
        </div>
      </header>

      {error && (
        <div className="dash-error">
          <strong>graphql error:</strong> {error}
        </div>
      )}
      {revenueError && (
        <div className="dash-error">
          <strong>revenue error:</strong> {revenueError}
        </div>
      )}

      {/* ── Section 0: Revenue ─────────────────────────────── */}
      <section className="dash-section">
        <h2 className="dash-h2">revenue</h2>
        <div className="dash-kpi-grid">
          <Kpi
            label="lifetime fees"
            value={revenue ? fmtUsd(revenue.lifetime_fees_usd) : "—"}
          />
          <Kpi
            label="unswept · ledger"
            value={revenue ? fmtUsd(revenue.unswept_fees_usd) : "—"}
          />
          <Kpi
            label="lifetime swept"
            value={revenue ? fmtUsd(revenue.lifetime_swept_usd) : "—"}
          />
          <Kpi
            label="last sweep"
            value={
              revenue?.last_sweep
                ? `${hoursAgo(revenue.last_sweep.when)} · ${fmtUsd(revenue.last_sweep.amount_usd)}`
                : "—"
            }
            small
          />
          <Kpi
            label="fees · 24h"
            value={
              revenue
                ? `${numberWithCommas(String(revenue.fees_24h.count))} · ${fmtUsd(revenue.fees_24h.sum_usd)}`
                : "—"
            }
            small
          />
        </div>
        <h3 className="dash-h3">on-chain fee collector balances</h3>
        <DashTable
          headers={["chain", "wallet", "usdc", "explorer"]}
          rows={
            revenue
              ? [
                  [
                    "base",
                    truncAddr(FEE_COLLECTOR_EVM_ADDR),
                    fmtUsd(revenue.fee_collector_balances.base_usdc),
                    `https://basescan.org/address/${FEE_COLLECTOR_EVM_ADDR}`,
                  ],
                  [
                    "tempo",
                    truncAddr(FEE_COLLECTOR_EVM_ADDR),
                    fmtUsd(revenue.fee_collector_balances.tempo_usdce),
                    `https://explorer.tempo.xyz/address/${FEE_COLLECTOR_EVM_ADDR}`,
                  ],
                  [
                    "solana",
                    truncAddr(FEE_COLLECTOR_SOL_ADDR),
                    fmtUsd(revenue.fee_collector_balances.solana_usdc),
                    `https://solscan.io/account/${FEE_COLLECTOR_SOL_ADDR}`,
                  ],
                ]
              : []
          }
          empty={revenue ? "no balances" : "loading…"}
          linkColumn={3}
        />
      </section>

      {/* ── Section 1: $ASS token overview ─────────────────── */}
      <section className="dash-section">
        <h2 className="dash-h2">$ASS token</h2>
        <div className="dash-kpi-grid">
          <Kpi label="total supply" value="1,000,000,000" suffix=" $ASS" />
          <Kpi
            label="holders"
            value={data ? numberWithCommas(String(data.totalHolders)) : "—"}
          />
          <Kpi
            label="transfers · 24h"
            value={data ? numberWithCommas(String(data.transfers24h.count)) : "—"}
          />
          <Kpi
            label="volume · 24h"
            value={data ? fmtAss(data.transfers24h.volumeRaw) : "—"}
            suffix=" $ASS"
          />
        </div>
        <h3 className="dash-h3">top 10 holders</h3>
        <DashTable
          headers={["#", "address", "balance", "% supply"]}
          rows={
            data
              ? data.topHolders.map((h, i) => [
                  String(i + 1),
                  truncAddr(h.id),
                  `${fmtAss(h.balance)} $ASS`,
                  pctOfSupply(BigInt(h.balance)),
                ])
              : []
          }
          empty={data ? "no holders yet" : "loading…"}
        />
      </section>

      {/* ── Section 2: Staking overview ────────────────────── */}
      <section className="dash-section">
        <h2 className="dash-h2">staking</h2>
        <div className="dash-kpi-grid">
          <Kpi
            label="total staked"
            value={
              data?.stakingGlobal
                ? fmtAss(data.stakingGlobal.total_supply)
                : "—"
            }
            suffix=" $ASS"
          />
          <Kpi
            label="stakers"
            value={data ? numberWithCommas(String(data.totalStakers)) : "—"}
          />
          <Kpi
            label="reward rate · per day"
            value={
              data?.stakingGlobal
                ? rewardPerDayUsdc(BigInt(data.stakingGlobal.current_reward_rate))
                : "—"
            }
          />
          <Kpi
            label="period finish"
            value={
              data?.stakingGlobal
                ? `${unixToDate(data.stakingGlobal.current_period_finish)} (${periodCountdown(
                    data.stakingGlobal.current_period_finish
                  )})`
                : "—"
            }
            small
          />
          <Kpi
            label="rewards distributed · all time"
            value={
              data?.stakingGlobal
                ? fmtUsdc(data.stakingGlobal.total_rewards_distributed)
                : "—"
            }
          />
        </div>
      </section>

      {/* ── Section 3: Top stakers ─────────────────────────── */}
      <section className="dash-section">
        <h2 className="dash-h2">top 10 stakers</h2>
        <DashTable
          headers={["#", "address", "current stake", "rewards claimed"]}
          rows={
            data
              ? data.topStakers.map((s, i) => [
                  String(i + 1),
                  truncAddr(s.id),
                  `${fmtAss(s.current_balance)} $ASS`,
                  fmtUsdc(s.total_rewards_claimed),
                ])
              : []
          }
          empty={data ? "no stakers yet" : "loading…"}
        />
      </section>

      {/* ── Section 4: Recent activity ─────────────────────── */}
      <section className="dash-section">
        <h2 className="dash-h2">recent activity</h2>
        <DashTable
          headers={["when", "address", "action", "amount"]}
          rows={recentFeed.map((f) => [timeAgo(f.ts), truncAddr(f.user), f.action, f.amount])}
          empty={data ? "no activity yet" : "loading…"}
        />
      </section>

      <footer className="dash-ft">
        <span>indexer · base mainnet · chain id 8453</span>
        <span>auto-refresh · 30s</span>
      </footer>
    </div>
  );
}

function Kpi({
  label,
  value,
  suffix,
  small,
}: {
  label: string;
  value: string;
  suffix?: string;
  small?: boolean;
}) {
  return (
    <div className="dash-kpi">
      <div className={`dash-kpi-val ${small ? "dash-kpi-val-sm" : ""}`}>
        <span className="dash-kpi-num">{value}</span>
        {suffix && <span className="dash-kpi-suffix">{suffix}</span>}
      </div>
      <div className="dash-kpi-label">{label}</div>
    </div>
  );
}

function DashTable({
  headers,
  rows,
  empty,
  linkColumn,
}: {
  headers: string[];
  rows: string[][];
  empty: string;
  // If set, the cell at this column index is rendered as an external link to its value.
  linkColumn?: number;
}) {
  return (
    <div className="dash-table-wrap">
      <table className="dash-table">
        <thead>
          <tr>
            {headers.map((h) => (
              <th key={h}>{h}</th>
            ))}
          </tr>
        </thead>
        <tbody>
          {rows.length === 0 ? (
            <tr>
              <td className="dash-empty" colSpan={headers.length}>
                {empty}
              </td>
            </tr>
          ) : (
            rows.map((row, i) => (
              <tr key={i}>
                {row.map((cell, j) => {
                  const cls = j === 0 ? "dash-td-rank" : j === 1 ? "dash-td-mono" : "dash-td-num";
                  if (linkColumn === j && cell) {
                    return (
                      <td key={j} className={cls}>
                        <a
                          href={cell}
                          target="_blank"
                          rel="noreferrer noopener"
                          className="dash-link"
                        >
                          view ↗
                        </a>
                      </td>
                    );
                  }
                  return (
                    <td key={j} className={cls}>
                      {cell}
                    </td>
                  );
                })}
              </tr>
            ))
          )}
        </tbody>
      </table>
    </div>
  );
}

// ── Inline styles (dashboard-only) ──────────────────────────────────

function DashStyles() {
  return (
    <style>{`
      .dash-page {
        position: relative;
        min-height: 100vh;
        max-width: 1100px;
        margin: 0 auto;
        padding: 32px clamp(16px, 4vw, 40px) 64px;
        font-family: var(--font-body, system-ui), system-ui, sans-serif;
        color: var(--fg);
      }
      .dash-hdr {
        display: flex;
        align-items: center;
        justify-content: space-between;
        gap: 24px;
        padding-bottom: 36px;
      }
      .dash-brand { display: inline-flex; align-items: center; gap: 12px; }
      .dash-mark {
        width: 36px; height: 36px; background: #fff; border-radius: 9px;
        display: inline-flex; align-items: center; justify-content: center;
        box-shadow: 0 6px 18px rgba(139, 126, 242, 0.4), 0 0 0 1px rgba(255, 255, 255, 0.08) inset;
      }
      .dash-mark img { width: 24px; height: 24px; }
      .dash-name { font-weight: 600; letter-spacing: -0.01em; }
      .dash-meta { display: inline-flex; align-items: center; gap: 12px; font-size: 13px; color: var(--fg-muted); }
      .dash-live {
        display: inline-flex; align-items: center; gap: 6px;
        padding: 4px 10px; border-radius: 999px;
        background: rgba(124, 58, 237, 0.12);
        color: var(--purple-soft);
        font-family: var(--font-mono), 'IBM Plex Mono', ui-monospace, monospace;
        font-size: 12px;
        text-transform: uppercase;
        letter-spacing: 0.06em;
      }
      .dash-live-err { background: rgba(231, 107, 130, 0.14); color: #e76b82; }
      .dash-pulse {
        width: 7px; height: 7px; border-radius: 50%;
        background: var(--purple-soft); display: inline-block;
        box-shadow: 0 0 0 0 rgba(165, 153, 255, 0.6);
        animation: dashPulse 1.6s ease-out infinite;
      }
      .dash-live-err .dash-pulse { background: #e76b82; box-shadow: 0 0 0 0 rgba(231, 107, 130, 0.5); }
      @keyframes dashPulse {
        0% { box-shadow: 0 0 0 0 rgba(165, 153, 255, 0.6); }
        70% { box-shadow: 0 0 0 8px rgba(165, 153, 255, 0); }
        100% { box-shadow: 0 0 0 0 rgba(165, 153, 255, 0); }
      }
      .dash-meta-text {
        font-family: var(--font-mono), 'IBM Plex Mono', ui-monospace, monospace;
        font-size: 12px;
        color: var(--fg-faint);
      }
      .dash-error {
        margin-bottom: 24px;
        padding: 12px 14px;
        border-radius: var(--radius-sm, 8px);
        background: rgba(231, 107, 130, 0.10);
        border: 1px solid rgba(231, 107, 130, 0.25);
        color: #e76b82;
        font-family: var(--font-mono), 'IBM Plex Mono', ui-monospace, monospace;
        font-size: 13px;
      }
      .dash-section {
        margin-bottom: 44px;
        padding: 24px;
        border-radius: var(--radius-md, 14px);
        background: rgba(18, 16, 31, 0.55);
        border: 1px solid rgba(139, 126, 242, 0.12);
      }
      .dash-h2 {
        margin: 0 0 18px;
        font-size: 22px;
        letter-spacing: -0.01em;
        font-weight: 600;
      }
      .dash-h3 {
        margin: 24px 0 10px;
        font-size: 14px;
        font-weight: 500;
        text-transform: uppercase;
        letter-spacing: 0.08em;
        color: var(--fg-muted);
      }
      .dash-kpi-grid {
        display: grid;
        grid-template-columns: repeat(auto-fit, minmax(220px, 1fr));
        gap: 14px;
      }
      .dash-kpi {
        padding: 14px 16px;
        border-radius: var(--radius-sm, 8px);
        background: rgba(10, 8, 20, 0.5);
        border: 1px solid rgba(139, 126, 242, 0.10);
      }
      .dash-kpi-val {
        font-family: var(--font-mono), 'IBM Plex Mono', ui-monospace, monospace;
        font-size: 22px;
        font-weight: 500;
        color: var(--fg);
        line-height: 1.2;
        word-break: break-word;
      }
      .dash-kpi-val-sm { font-size: 14px; }
      .dash-kpi-suffix { color: var(--fg-faint); font-size: 14px; margin-left: 4px; }
      .dash-kpi-label {
        margin-top: 6px;
        font-size: 11px;
        text-transform: uppercase;
        letter-spacing: 0.08em;
        color: var(--fg-faint);
      }
      .dash-table-wrap { overflow-x: auto; }
      .dash-table {
        width: 100%;
        border-collapse: collapse;
        font-family: var(--font-mono), 'IBM Plex Mono', ui-monospace, monospace;
        font-size: 13px;
      }
      .dash-table th {
        text-align: left;
        padding: 8px 12px;
        border-bottom: 1px solid rgba(139, 126, 242, 0.18);
        color: var(--fg-faint);
        font-weight: 500;
        text-transform: uppercase;
        letter-spacing: 0.06em;
        font-size: 11px;
      }
      .dash-table td {
        padding: 9px 12px;
        border-bottom: 1px solid rgba(139, 126, 242, 0.06);
        color: var(--fg);
      }
      .dash-table tr:last-child td { border-bottom: none; }
      .dash-td-rank { color: var(--fg-faint); width: 38px; }
      .dash-td-mono { color: var(--purple-soft); }
      .dash-td-num { font-variant-numeric: tabular-nums; }
      .dash-link {
        color: var(--purple-soft);
        text-decoration: none;
        border-bottom: 1px dotted rgba(165, 153, 255, 0.4);
      }
      .dash-link:hover { border-bottom-color: var(--purple-soft); }
      .dash-empty {
        text-align: center;
        padding: 24px 12px !important;
        color: var(--fg-faint);
      }
      .dash-ft {
        margin-top: 32px;
        padding-top: 24px;
        border-top: 1px solid rgba(139, 126, 242, 0.10);
        font-size: 12px;
        color: var(--fg-faint);
        font-family: var(--font-mono), 'IBM Plex Mono', ui-monospace, monospace;
        display: flex;
        justify-content: space-between;
      }
      .dash-checking {
        min-height: 100vh;
        display: flex;
        align-items: center;
        justify-content: center;
      }
      .dash-checking-inner {
        display: inline-flex;
        align-items: center;
        gap: 10px;
        color: var(--fg-muted);
        font-family: var(--font-mono), 'IBM Plex Mono', ui-monospace, monospace;
        font-size: 13px;
      }
    `}</style>
  );
}
