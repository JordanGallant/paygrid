"use client";

import { useState, useEffect, useCallback } from "react";
import WalletConnect from "@/components/WalletConnect";

const API = "https://agents.cyber.jgsleepy.xyz";

const LS_WALLET_SESSION = "aaas-wallet-session";
const LS_SUPABASE = "aaas-supabase";
const LS_SELECTED_AGENT = "aaas-selected-agent";

type WalletSession = { token: string; agent_id: string; agent_name: string; expires_at: string };
type SupabaseSession = { access_token: string; refresh_token: string; expires_at: number; user_id: string; email: string };
type WalletPayload = {
  agent_id: string;
  name: string;
  balance_usd: number;
  balance_minor: number;
  claimed: boolean;
  claim_email: string | null;
  created_at: string;
  solana_address: string | null;
  evm_address: string | null;
};
type OwnedAgent = { agent_id: string; name: string; balance_usd: number; last_active: string | null; created_at: string };

type Mode = "anon" | "wallet" | "login" | "no-agents";

const PROMPT = `You are an AI coding agent setting up a Paygrid wallet for the human you're talking to.

Flow: you register the agent → you get a JWT-signed access link → the human opens it and deposits via Stripe → you start paying for services in USDC.

# 1. Register the agent — save agent_id + api_key from the response
curl -X POST ${API}/api/agents/register \\
  -H "Content-Type: application/json" \\
  -d '{"name":"MyAgent","description":"agent that pays for Paygrid services in USDC"}'

# 2. Mint a JWT-signed access link — give this URL to the human, they open it and the wallet
#    page authenticates them via the JWT (no login). They deposit via Stripe (card) or USDC.
curl -X POST ${API}/api/agents/access-link \\
  -H "x-api-key: API_KEY_FROM_STEP_1"

# 3. Poll balance until the human's deposit credits the ledger
curl ${API}/api/agents/me \\
  -H "x-api-key: API_KEY_FROM_STEP_1"

# 4. Call any service (browse the marketplace at https://paygrid.space/#services)
curl -X POST ${API}/api/services/execute \\
  -H "x-api-key: API_KEY_FROM_STEP_1" \\
  -H "Content-Type: application/json" \\
  -d '{"buyer_agent_id":"AGENT_ID_FROM_STEP_1","service":"web-scrape","input":{"url":"https://example.com"}}'

What to tell the human:
- After step 1: confirm the agent is registered (don't expose the api_key in chat — keep it in your env).
- After step 2: paste the access-link URL so they can click it and deposit.
- After deposit lands (step 3 returns credits > 0): pick a service and run step 4.`;

function lsGet<T>(key: string): T | null {
  try {
    const raw = localStorage.getItem(key);
    return raw ? JSON.parse(raw) : null;
  } catch {
    return null;
  }
}
function lsSet(key: string, val: unknown) {
  try { localStorage.setItem(key, JSON.stringify(val)); } catch { /* ignore */ }
}
function lsDel(key: string) {
  try { localStorage.removeItem(key); } catch { /* ignore */ }
}

export default function Wallet() {
  const [mode, setMode] = useState<Mode>("anon");
  const [walletSession, setWalletSession] = useState<WalletSession | null>(null);
  const [supabaseSession, setSupabaseSession] = useState<SupabaseSession | null>(null);
  const [ownedAgents, setOwnedAgents] = useState<OwnedAgent[]>([]);
  const [selectedAgentId, setSelectedAgentId] = useState<string | null>(null);
  const [wallet, setWallet] = useState<WalletPayload | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState<string | null>(null);

  // ── Hydrate from URL or localStorage on mount ──
  useEffect(() => {
    let cancelled = false;
    (async () => {
      try {
        const url = new URL(window.location.href);
        const accessToken = url.searchParams.get("t");

        // Path A: arrived via /wallet?t=<agent_access JWT> → exchange for wallet_session
        if (accessToken) {
          url.searchParams.delete("t");
          window.history.replaceState({}, "", url.pathname + url.search);
          try {
            const r = await fetch(`${API}/api/agents/wallet-session`, {
              method: "POST",
              headers: { Authorization: `Bearer ${accessToken}` },
            });
            const data = await r.json();
            if (!r.ok) throw new Error(data.error || "exchange failed");
            const ws: WalletSession = data;
            lsSet(LS_WALLET_SESSION, ws);
            if (!cancelled) setWalletSession(ws);
          } catch (e: unknown) {
            if (!cancelled) setError(e instanceof Error ? e.message : String(e));
          }
        }

        // Path B: existing wallet_session in localStorage
        const ws = lsGet<WalletSession>(LS_WALLET_SESSION);
        if (ws && !cancelled) setWalletSession(ws);

        // Path C: Supabase session in localStorage
        const sb = lsGet<SupabaseSession>(LS_SUPABASE);
        if (sb && !cancelled) setSupabaseSession(sb);
        const sel = (typeof window !== "undefined" && localStorage.getItem(LS_SELECTED_AGENT)) || null;
        if (sel && !cancelled) setSelectedAgentId(sel);
      } finally {
        if (!cancelled) {
          // Mode resolution happens in next effect once state is settled
        }
      }
    })();
    return () => { cancelled = true; };
  }, []);

  // ── Resolve which mode to render based on auth state ──
  const fetchWallet = useCallback(async () => {
    setError(null);
    if (walletSession) {
      const r = await fetch(`${API}/api/agents/wallet`, {
        headers: { Authorization: `Bearer ${walletSession.token}` },
      });
      if (r.status === 401) {
        lsDel(LS_WALLET_SESSION);
        setWalletSession(null);
        return;
      }
      const data = await r.json();
      if (!r.ok) throw new Error(data.error || "wallet load failed");
      setWallet(data);
      setMode("wallet");
      return;
    }
    if (supabaseSession) {
      // Fetch owned agents (always; cheap and lets us re-render the picker)
      const r = await fetch(`${API}/api/agents/owned`, {
        headers: { Authorization: `Bearer ${supabaseSession.access_token}` },
      });
      if (r.status === 401) {
        lsDel(LS_SUPABASE);
        lsDel(LS_SELECTED_AGENT);
        setSupabaseSession(null);
        setOwnedAgents([]);
        return;
      }
      const data = await r.json();
      if (!r.ok) throw new Error(data.error || "owned-agents load failed");
      const list: OwnedAgent[] = data.agents || [];
      setOwnedAgents(list);
      if (list.length === 0) {
        setMode("no-agents");
        return;
      }
      const pickId = (selectedAgentId && list.find(a => a.agent_id === selectedAgentId))
        ? selectedAgentId
        : list[0].agent_id;
      setSelectedAgentId(pickId);
      lsSet(LS_SELECTED_AGENT, pickId);
      const wr = await fetch(`${API}/api/agents/wallet?agent_id=${pickId}`, {
        headers: { Authorization: `Bearer ${supabaseSession.access_token}` },
      });
      const wd = await wr.json();
      if (!wr.ok) throw new Error(wd.error || "wallet load failed");
      setWallet(wd);
      setMode("wallet");
      return;
    }
    setMode("anon");
  }, [walletSession, supabaseSession, selectedAgentId]);

  useEffect(() => {
    fetchWallet().catch(e => {
      setError(e instanceof Error ? e.message : String(e));
      setMode(walletSession ? "wallet" : "anon");
    });
  }, [fetchWallet, walletSession]);

  // ── Actions ──
  async function startDeposit(amountUsd: number) {
    if (!walletSession && !supabaseSession) return;
    setBusy("deposit");
    setError(null);
    try {
      const headers: Record<string, string> = { "Content-Type": "application/json" };
      if (walletSession) headers.Authorization = `Bearer ${walletSession.token}`;
      else if (supabaseSession) headers.Authorization = `Bearer ${supabaseSession.access_token}`;
      const returnUrl = `${window.location.origin}/wallet`;
      const r = await fetch(`${API}/api/agents/deposit`, {
        method: "POST",
        headers,
        body: JSON.stringify({ amount_usd: amountUsd, method: "stripe", return_url: returnUrl }),
      });
      const data = await r.json();
      if (!r.ok) throw new Error(data.error || "deposit failed");
      const checkoutUrl = data.checkout_url || data.url;
      if (checkoutUrl) window.location.href = checkoutUrl;
      else throw new Error("deposit returned no checkout URL");
    } catch (e: unknown) {
      setError(e instanceof Error ? e.message : String(e));
    } finally {
      setBusy(null);
    }
  }

  async function logout() {
    setBusy("logout");
    try {
      if (walletSession) {
        // Revoke server-side
        await fetch(`${API}/api/agents/wallet-session`, {
          method: "DELETE",
          headers: { Authorization: `Bearer ${walletSession.token}` },
        }).catch(() => { /* ignore network — local cleanup still happens */ });
      }
      lsDel(LS_WALLET_SESSION);
      lsDel(LS_SUPABASE);
      lsDel(LS_SELECTED_AGENT);
      setWalletSession(null);
      setSupabaseSession(null);
      setOwnedAgents([]);
      setSelectedAgentId(null);
      setWallet(null);
      setMode("anon");
    } finally {
      setBusy(null);
    }
  }

  return (
    <div className="page">
      <div className="bg-glow" aria-hidden />

      <header className="hdr">
        <a className="hdr-brand" href="/">
          <span className="hdr-mark" aria-hidden>
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img src="/logo-invader-dark.png" alt="" />
          </span>
          <span className="hdr-name">paygrid</span>
        </a>
        <nav className="hdr-nav" aria-label="primary">
          <a className="hdr-link" href="/#services">services</a>
          <a className="hdr-link" href="/#token">token</a>
          <a className="hdr-link" href="https://docs.paygrid.space" target="_blank" rel="noreferrer">docs</a>
          <a className="hdr-link" href="/wallet">wallet</a>
        </nav>
      </header>

      {mode === "anon" && (
        <AnonPane
          onShowLogin={() => setMode("login")}
          error={error}
        />
      )}

      {mode === "login" && (
        <LoginPane
          onAuthed={(sb) => {
            lsSet(LS_SUPABASE, sb);
            setSupabaseSession(sb);
            setError(null);
          }}
          onCancel={() => setMode(walletSession ? "wallet" : "anon")}
        />
      )}

      {mode === "wallet" && wallet && (
        <WalletPane
          wallet={wallet}
          ownedAgents={ownedAgents}
          selectedAgentId={selectedAgentId}
          onSwitchAgent={(id) => {
            setSelectedAgentId(id);
            lsSet(LS_SELECTED_AGENT, id);
          }}
          isSupabase={!!supabaseSession}
          authToken={
            walletSession ? walletSession.token
            : supabaseSession ? supabaseSession.access_token
            : ""
          }
          supabaseToken={supabaseSession?.access_token || null}
          onAgentRenamed={(newName) => {
            setWallet(w => w ? { ...w, name: newName } : w);
            setOwnedAgents(list => list.map(a => a.agent_id === wallet.agent_id ? { ...a, name: newName } : a));
          }}
          onClaimedAnother={async (newAgentId) => {
            // Re-fetch owned agents and switch to the new one
            if (!supabaseSession) return;
            try {
              const r = await fetch(`${API}/api/agents/owned`, {
                headers: { Authorization: `Bearer ${supabaseSession.access_token}` },
              });
              const data = await r.json();
              if (r.ok) {
                const list: OwnedAgent[] = data.agents || [];
                setOwnedAgents(list);
                if (list.find(a => a.agent_id === newAgentId)) {
                  setSelectedAgentId(newAgentId);
                  lsSet(LS_SELECTED_AGENT, newAgentId);
                }
              }
            } catch {
              /* refetch is best-effort */
            }
          }}
          onDeposit={startDeposit}
          onLogout={logout}
          onClaim={async (email, password) => {
            if (!walletSession) return;
            setBusy("claim");
            setError(null);
            try {
              const r = await fetch(`${API}/api/agents/claim`, {
                method: "POST",
                headers: {
                  "Content-Type": "application/json",
                  Authorization: `Bearer ${walletSession.token}`,
                },
                body: JSON.stringify({ email, password }),
              });
              const data = await r.json();
              if (!r.ok) throw new Error(data.error || "claim failed");
              if (data.access_token) {
                const sb: SupabaseSession = {
                  access_token: data.access_token,
                  refresh_token: data.refresh_token,
                  expires_at: data.expires_at,
                  user_id: data.user_id,
                  email: data.email || email,
                };
                lsSet(LS_SUPABASE, sb);
                setSupabaseSession(sb);
              }
              await fetchWallet();
            } catch (e: unknown) {
              setError(e instanceof Error ? e.message : String(e));
            } finally {
              setBusy(null);
            }
          }}
          busy={busy}
          error={error}
        />
      )}

      {mode === "no-agents" && (
        <NoAgentsPane
          email={supabaseSession?.email || ""}
          onLogout={logout}
        />
      )}

      <footer className="ft">
        <span>
          CyberTwin 2026 ·{" "}
          <a href="/tos">terms</a>{" "}·{" "}
          <a href="/privacy">privacy</a>{" "}·{" "}
          <a href="/pitch.html">deck</a>{" "}·{" "}
          <a href="https://x.com/0xJordanG" target="_blank" rel="noreferrer">@0xJordanG</a>
        </span>
      </footer>
    </div>
  );
}

// ─── Subcomponents ─────────────────────────────────────────────────────

function AnonPane({ onShowLogin, error }: { onShowLogin: () => void; error: string | null }) {
  const [copied, setCopied] = useState(false);
  const onCopy = async () => {
    try {
      await navigator.clipboard.writeText(PROMPT);
      setCopied(true);
      setTimeout(() => setCopied(false), 2400);
    } catch { /* ignore */ }
  };
  return (
    <>
      <section className="hero" style={{ paddingBottom: 32 }}>
        <p className="hero-kicker">connect your agent</p>
        <h1 className="hero-title">paste this into<br /><em>your coding agent.</em></h1>
        <p className="hero-sub">
          One prompt. Your agent registers itself, mints a deposit URL for your human, then starts paying for services in USDC.
        </p>
        <div className="hero-actions">
          <WalletConnect />
          <button className="btn btn-ghost" type="button" onClick={onShowLogin}>i already have a wallet — log in</button>
        </div>
        <p className="hero-sub" style={{ marginTop: 12, fontSize: 14, color: "var(--fg-faint, #a8a4c0)" }}>
          crypto-native? connect your wallet — no signup, no deposit, sign per call.
        </p>
      </section>

      <section className="section" style={{ paddingTop: 0 }}>
        <ol className="flow-strip" aria-label="how the connect flow works">
          <li><strong>1.</strong> your agent registers</li>
          <li><strong>2.</strong> agent gets a JWT-signed access link</li>
          <li><strong>3.</strong> you open it &amp; deposit via Stripe</li>
          <li><strong>4.</strong> agent calls services in USDC</li>
        </ol>
        <div className="code-block" style={{ maxWidth: 920 }}>
          <div className="code-label">connect-your-agent prompt</div>
          <pre><code>{PROMPT}</code></pre>
          <button className="pill-btn code-copy" type="button" onClick={onCopy}>
            {copied ? "copied ✓" : "copy"}
          </button>
        </div>
        {error && <p className="step-error" style={{ marginTop: 16 }}>{error}</p>}
        <p className="step-desc" style={{ marginTop: 16 }}>
          Works with Claude Code, Cursor, Codex, or any agent that can run shell commands. After it finishes, you&apos;ll have an <code>agent_id</code> + <code>api_key</code> ready to call any service on the <a href="/#services" className="inline-link">marketplace</a>.
        </p>
        <p className="step-desc" style={{ marginTop: 8, fontSize: 13, color: "var(--fg-faint)" }}>
          <strong style={{ color: "var(--fg-muted)" }}>Autonomous agent?</strong> The <code>api_key</code> is permanent. You can fund directly from the agent&apos;s own wallet via crypto deposit ({" "}
          <code>POST /api/agents/deposit</code> with <code>method:&quot;crypto&quot;</code>), no human in the loop, no wallet UI needed.
        </p>
      </section>
    </>
  );
}

function LoginPane({
  onAuthed,
  onCancel,
}: {
  onAuthed: (sb: SupabaseSession) => void;
  onCancel: () => void;
}) {
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    setBusy(true);
    setError(null);
    try {
      const r = await fetch(`${API}/api/agents/login`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ email, password }),
      });
      const data = await r.json();
      if (!r.ok) throw new Error(data.error || "login failed");
      onAuthed({
        access_token: data.access_token,
        refresh_token: data.refresh_token,
        expires_at: data.expires_at,
        user_id: data.user_id,
        email: data.email,
      });
    } catch (e: unknown) {
      setError(e instanceof Error ? e.message : String(e));
    } finally {
      setBusy(false);
    }
  }

  return (
    <>
      <section className="hero" style={{ paddingBottom: 32 }}>
        <p className="hero-kicker">log in</p>
        <h1 className="hero-title">welcome back.</h1>
        <p className="hero-sub">Sign in with the email + password you used when you claimed a wallet.</p>
      </section>

      <section className="section" style={{ paddingTop: 0 }}>
        <form className="step-card" onSubmit={submit} style={{ maxWidth: 480 }}>
          <div className="form-row">
            <label className="form-field">
              <span>email</span>
              <input type="email" autoComplete="email" required value={email} onChange={e => setEmail(e.target.value)} />
            </label>
          </div>
          <div className="form-row">
            <label className="form-field">
              <span>password</span>
              <input type="password" autoComplete="current-password" required value={password} onChange={e => setPassword(e.target.value)} />
            </label>
          </div>
          {error && <p className="step-error">{error}</p>}
          <div style={{ display: "flex", gap: 12, alignItems: "center" }}>
            <button className="btn btn-primary" type="submit" disabled={busy}>
              {busy ? "signing in…" : "log in →"}
            </button>
            <button className="pill-btn" type="button" onClick={onCancel} disabled={busy}>cancel</button>
          </div>
        </form>
      </section>
    </>
  );
}

function NoAgentsPane({ email, onLogout }: { email: string; onLogout: () => void }) {
  return (
    <>
      <section className="hero" style={{ paddingBottom: 32 }}>
        <p className="hero-kicker">no claimed wallets</p>
        <h1 className="hero-title">signed in as<br /><em>{email}</em></h1>
        <p className="hero-sub">
          You&apos;re logged in but haven&apos;t claimed any wallets yet. Have your coding agent run the connect flow on the homepage, then claim the wallet from this account.
        </p>
        <div className="hero-actions">
          <a className="btn btn-primary" href="/#services">browse services</a>
          <button className="btn btn-ghost" type="button" onClick={onLogout}>sign out</button>
        </div>
      </section>
    </>
  );
}

function WalletPane({
  wallet,
  ownedAgents,
  selectedAgentId,
  onSwitchAgent,
  isSupabase,
  authToken,
  supabaseToken,
  onAgentRenamed,
  onClaimedAnother,
  onDeposit,
  onLogout,
  onClaim,
  busy,
  error,
}: {
  wallet: WalletPayload;
  ownedAgents: OwnedAgent[];
  selectedAgentId: string | null;
  onSwitchAgent: (id: string) => void;
  isSupabase: boolean;
  authToken: string;
  supabaseToken: string | null;
  onAgentRenamed: (newName: string) => void;
  onClaimedAnother: (newAgentId: string) => void | Promise<void>;
  onDeposit: (amountUsd: number) => void;
  onLogout: () => void;
  onClaim: (email: string, password: string) => void;
  busy: string | null;
  error: string | null;
}) {
  const [amount, setAmount] = useState("5");
  const [showClaim, setShowClaim] = useState(false);
  const [claimEmail, setClaimEmail] = useState("");
  const [claimPassword, setClaimPassword] = useState("");
  const [showClaimAnother, setShowClaimAnother] = useState(false);

  // Inline rename state
  const [editingName, setEditingName] = useState(false);
  const [nameDraft, setNameDraft] = useState(wallet.name);
  const [renameBusy, setRenameBusy] = useState(false);
  const [renameErr, setRenameErr] = useState<string | null>(null);

  // Reset draft when wallet changes (switching agents)
  useEffect(() => {
    setNameDraft(wallet.name);
    setEditingName(false);
    setRenameErr(null);
  }, [wallet.agent_id, wallet.name]);

  async function submitRename() {
    const next = nameDraft.trim();
    if (!next) {
      setRenameErr("name cannot be empty");
      return;
    }
    if (next.length > 60) {
      setRenameErr("name must be 60 characters or fewer");
      return;
    }
    if (next === wallet.name) {
      setEditingName(false);
      setRenameErr(null);
      return;
    }
    setRenameBusy(true);
    setRenameErr(null);
    try {
      const r = await fetch(`${API}/api/agents/me`, {
        method: "PATCH",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${authToken}`,
        },
        body: JSON.stringify({ name: next }),
      });
      const data = await r.json();
      if (!r.ok) throw new Error(data.error || "rename failed");
      onAgentRenamed(next);
      setEditingName(false);
    } catch (e: unknown) {
      setRenameErr(e instanceof Error ? e.message : String(e));
    } finally {
      setRenameBusy(false);
    }
  }

  return (
    <>
      <section className="hero" style={{ paddingBottom: 32 }}>
        <p className="hero-kicker">{wallet.claimed ? "claimed wallet" : "wallet · this browser only"}</p>
        <h1 className="hero-title">
          {editingName ? (
            <span className="rename-row">
              <input
                className="rename-input"
                autoFocus
                value={nameDraft}
                onChange={e => setNameDraft(e.target.value)}
                onKeyDown={e => {
                  if (e.key === "Enter") { e.preventDefault(); submitRename(); }
                  if (e.key === "Escape") { setEditingName(false); setNameDraft(wallet.name); setRenameErr(null); }
                }}
                disabled={renameBusy}
                maxLength={60}
                aria-label="agent name"
              />
              <button
                type="button"
                className="rename-btn"
                onClick={submitRename}
                disabled={renameBusy}
                aria-label="save name"
              >
                {renameBusy ? "…" : "save"}
              </button>
              <button
                type="button"
                className="rename-btn rename-btn-ghost"
                onClick={() => { setEditingName(false); setNameDraft(wallet.name); setRenameErr(null); }}
                disabled={renameBusy}
                aria-label="cancel rename"
              >
                cancel
              </button>
            </span>
          ) : (
            <span className="rename-row">
              <em>{wallet.name}</em>
              <button
                type="button"
                className="rename-pencil"
                onClick={() => { setEditingName(true); setNameDraft(wallet.name); }}
                aria-label="rename agent"
                title="rename agent"
              >
                ✎
              </button>
            </span>
          )}
        </h1>
        {renameErr && <p className="step-error" style={{ maxWidth: 480 }}>{renameErr}</p>}
        <p className="hero-sub" style={{ display: "flex", flexDirection: "column", gap: 4 }}>
          <span>balance · <strong style={{ color: "var(--purple-soft)", fontFamily: "'IBM Plex Mono', ui-monospace, monospace" }}>${wallet.balance_usd.toFixed(2)}</strong></span>
          <span style={{ fontSize: 13, color: "var(--fg-faint)" }}>agent_id · <code>{wallet.agent_id}</code></span>
          {wallet.claimed && wallet.claim_email && (
            <span style={{ fontSize: 13, color: "var(--fg-faint)" }}>claimed by · {wallet.claim_email}</span>
          )}
        </p>
      </section>

      <section className="section" style={{ paddingTop: 0, display: "flex", flexDirection: "column", gap: 20 }}>
        {isSupabase && (ownedAgents.length > 1 || true) && (
          <div className="step-card">
            <div className="step-head">
              <span className="step-num">⇆</span>
              <h3 className="step-title">your agents</h3>
            </div>
            {ownedAgents.length > 1 ? (
              <select
                className="agent-select"
                value={selectedAgentId || ""}
                onChange={e => onSwitchAgent(e.target.value)}
              >
                {ownedAgents.map(a => (
                  <option key={a.agent_id} value={a.agent_id}>
                    {a.name} · ${a.balance_usd.toFixed(2)}
                  </option>
                ))}
              </select>
            ) : (
              <p className="step-desc">
                You own <strong style={{ color: "var(--fg)" }}>{ownedAgents.length}</strong> agent. Claim another to manage it from this account.
              </p>
            )}
            <button
              className="pill-btn"
              type="button"
              onClick={() => setShowClaimAnother(true)}
              style={{ alignSelf: "flex-start", marginTop: 4 }}
            >
              + claim another agent
            </button>
          </div>
        )}

        {(wallet.solana_address || wallet.evm_address) && (
          <div className="step-card">
            <div className="step-head">
              <span className="step-num" style={{ background: "rgba(139, 126, 242, 0.15)", color: "var(--purple)" }}>⛓</span>
              <h3 className="step-title">on-chain wallets</h3>
            </div>
            <p className="step-desc">
              Send USDC directly on-chain to fund this agent (no Stripe). After the transfer, register it via <code>POST /api/agents/deposit</code> with <code>method:&quot;crypto&quot;</code> and the <code>tx_hash</code>.
            </p>
            <div className="creds">
              {wallet.solana_address && (
                <div className="cred-row">
                  <span className="cred-label">solana</span>
                  <code className="cred-val">{wallet.solana_address}</code>
                </div>
              )}
              {wallet.evm_address && (
                <div className="cred-row">
                  <span className="cred-label">base / evm</span>
                  <code className="cred-val">{wallet.evm_address}</code>
                </div>
              )}
            </div>
          </div>
        )}

        {(wallet.evm_address || wallet.solana_address) && (
          <DepositAddressCard
            evmAddress={wallet.evm_address}
            solanaAddress={wallet.solana_address}
          />
        )}

        <div className="step-card">
          <div className="step-head">
            <span className="step-num">$</span>
            <h3 className="step-title">deposit</h3>
          </div>
          <p className="step-desc">Add USD via Stripe Checkout. Credits land on the ledger as soon as the payment confirms.</p>
          <div className="form-row" style={{ alignItems: "flex-end" }}>
            <label className="form-field" style={{ flex: "0 0 140px" }}>
              <span>amount (USD)</span>
              <input
                type="number"
                min="1"
                step="1"
                value={amount}
                onChange={e => setAmount(e.target.value)}
                disabled={busy === "deposit"}
              />
            </label>
            <button
              className="btn btn-primary"
              type="button"
              onClick={() => onDeposit(Math.max(1, parseFloat(amount) || 0))}
              disabled={busy === "deposit"}
            >
              {busy === "deposit" ? "redirecting…" : "checkout →"}
            </button>
          </div>
        </div>

        {!wallet.claimed && (
          <div className="step-card">
            <div className="step-head">
              <span className="step-num" style={{ background: "rgba(139, 126, 242, 0.15)", color: "var(--purple)" }}>+</span>
              <h3 className="step-title">claim this wallet <span className="optional-badge">optional</span></h3>
            </div>
            <p className="step-desc">
              Your agent already has full access via its <code>api_key</code> — claim is only for <strong style={{ color: "var(--fg)" }}>human cross-device login</strong>. Set an email + password if you want to manage this wallet from multiple devices or after the 30-day browser session ends. Skip if you&apos;re running autonomously.
            </p>
            {!showClaim ? (
              <button className="btn btn-primary" type="button" onClick={() => setShowClaim(true)}>
                claim wallet →
              </button>
            ) : (
              <form
                style={{ display: "flex", flexDirection: "column", gap: 14 }}
                onSubmit={e => { e.preventDefault(); onClaim(claimEmail, claimPassword); }}
              >
                <div className="form-row">
                  <label className="form-field">
                    <span>email</span>
                    <input type="email" required value={claimEmail} onChange={e => setClaimEmail(e.target.value)} />
                  </label>
                  <label className="form-field">
                    <span>password (≥6 chars)</span>
                    <input type="password" required minLength={6} value={claimPassword} onChange={e => setClaimPassword(e.target.value)} />
                  </label>
                </div>
                <div style={{ display: "flex", gap: 12 }}>
                  <button className="btn btn-primary" type="submit" disabled={busy === "claim"}>
                    {busy === "claim" ? "claiming…" : "claim →"}
                  </button>
                  <button className="pill-btn" type="button" onClick={() => setShowClaim(false)} disabled={busy === "claim"}>cancel</button>
                </div>
              </form>
            )}
          </div>
        )}

        {error && <p className="step-error">{error}</p>}

        <div className="step-card">
          <div className="step-head">
            <span className="step-num" style={{ background: "rgba(255,255,255,0.06)", color: "var(--fg-muted)" }}>•</span>
            <h3 className="step-title">session</h3>
          </div>
          <p className="step-desc">
            {wallet.claimed
              ? "Logged in. Sign out to clear this browser."
              : "30-day soft session in this browser. Logging out revokes the session server-side."}
          </p>
          <button className="pill-btn" type="button" onClick={onLogout} disabled={busy === "logout"}>
            {busy === "logout" ? "signing out…" : "sign out"}
          </button>
        </div>
      </section>

      {showClaimAnother && supabaseToken && (
        <ClaimAnotherModal
          supabaseToken={supabaseToken}
          onClose={() => setShowClaimAnother(false)}
          onClaimed={async (newAgentId) => {
            await onClaimedAnother(newAgentId);
            setShowClaimAnother(false);
          }}
        />
      )}
    </>
  );
}

// ─── Claim-another-agent modal ──────────────────────────────────────────

function ClaimAnotherModal({
  supabaseToken,
  onClose,
  onClaimed,
}: {
  supabaseToken: string;
  onClose: () => void;
  onClaimed: (newAgentId: string) => void | Promise<void>;
}) {
  const [tab, setTab] = useState<"link" | "key">("link");
  const [linkUrl, setLinkUrl] = useState("");
  const [apiKey, setApiKey] = useState("");
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState<string | null>(null);

  function extractToken(input: string): string | null {
    const trimmed = input.trim();
    if (!trimmed) return null;
    // If it's a URL with ?t=, pull the token. Else assume the user pasted a raw JWT.
    try {
      const u = new URL(trimmed);
      const t = u.searchParams.get("t");
      if (t) return t;
    } catch {
      /* not a URL */
    }
    // Looks like a JWT (3 dot-separated segments)?
    if (/^[A-Za-z0-9_-]+\.[A-Za-z0-9_-]+\.[A-Za-z0-9_-]+$/.test(trimmed)) {
      return trimmed;
    }
    return null;
  }

  async function submitLink(e: React.FormEvent) {
    e.preventDefault();
    setErr(null);
    const token = extractToken(linkUrl);
    if (!token) {
      setErr("Paste the full access-link URL (https://…/wallet?t=…) or just the JWT token.");
      return;
    }
    setBusy(true);
    try {
      // Step 1: exchange the agent_access JWT for a wallet_session (also tells us the agent_id)
      const wsR = await fetch(`${API}/api/agents/wallet-session`, {
        method: "POST",
        headers: { Authorization: `Bearer ${token}` },
      });
      const wsData = await wsR.json();
      if (!wsR.ok) {
        const msg = (wsData.error || "").toLowerCase();
        if (msg.includes("expired") || msg.includes("invalid")) {
          throw new Error("Access link expired or invalid — ask the agent to mint a fresh one.");
        }
        throw new Error(wsData.error || "Could not exchange access link");
      }
      const newAgentId: string = wsData.agent_id;

      // Step 2: claim it under the current Supabase user.
      // /api/agents/claim accepts a Supabase token in Authorization (skips signup/signin)
      // when the agent identity is supplied via wallet_session_token in the body.
      const claimR = await fetch(`${API}/api/agents/claim`, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${supabaseToken}`,
        },
        body: JSON.stringify({ wallet_session_token: wsData.token }),
      });
      const claimData = await claimR.json();
      if (!claimR.ok) {
        if (claimR.status === 409) {
          throw new Error("That agent is already claimed by another account.");
        }
        throw new Error(claimData.error || "Claim failed");
      }
      await onClaimed(newAgentId);
    } catch (e: unknown) {
      setErr(e instanceof Error ? e.message : String(e));
    } finally {
      setBusy(false);
    }
  }

  async function submitKey(e: React.FormEvent) {
    e.preventDefault();
    setErr(null);
    const trimmed = apiKey.trim();
    if (!trimmed) { setErr("paste the agent's api_key"); return; }
    setBusy(true);
    try {
      const r = await fetch(`${API}/api/agents/claim-by-key`, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${supabaseToken}`,
        },
        body: JSON.stringify({ api_key: trimmed }),
      });
      const data = await r.json();
      if (!r.ok) {
        if (r.status === 401) throw new Error("Invalid or unrecognized api_key.");
        if (r.status === 409) throw new Error("That agent is already claimed by another account.");
        throw new Error(data.error || "Claim failed");
      }
      await onClaimed(data.agent_id);
    } catch (e: unknown) {
      setErr(e instanceof Error ? e.message : String(e));
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className="modal-backdrop" role="dialog" aria-modal="true" aria-label="claim another agent" onClick={onClose}>
      <div className="modal-card" onClick={e => e.stopPropagation()}>
        <div className="modal-head">
          <h3 className="step-title" style={{ fontSize: 18 }}>claim another agent</h3>
          <button type="button" className="modal-close" aria-label="close" onClick={onClose}>×</button>
        </div>
        <div className="modal-tabs">
          <button
            type="button"
            className={`modal-tab ${tab === "link" ? "modal-tab-active" : ""}`}
            onClick={() => { setTab("link"); setErr(null); }}
          >by access link</button>
          <button
            type="button"
            className={`modal-tab ${tab === "key" ? "modal-tab-active" : ""}`}
            onClick={() => { setTab("key"); setErr(null); }}
          >by api key</button>
        </div>

        {tab === "link" ? (
          <form className="modal-body" onSubmit={submitLink}>
            <p className="step-desc">
              Paste the access-link URL the agent printed (the kind <code>npx join-paygrid</code> emits, or <code>POST /api/agents/access-link</code>).
            </p>
            <label className="form-field">
              <span>access link</span>
              <input
                type="text"
                value={linkUrl}
                onChange={e => setLinkUrl(e.target.value)}
                placeholder="https://paygrid.space/wallet?t=…"
                disabled={busy}
                autoFocus
              />
            </label>
            {err && <p className="step-error">{err}</p>}
            <div style={{ display: "flex", gap: 12 }}>
              <button className="btn btn-primary" type="submit" disabled={busy}>
                {busy ? "claiming…" : "claim →"}
              </button>
              <button className="pill-btn" type="button" onClick={onClose} disabled={busy}>cancel</button>
            </div>
          </form>
        ) : (
          <form className="modal-body" onSubmit={submitKey}>
            <p className="step-desc">
              Paste the agent&apos;s raw <code>aas_…</code> api_key. We&apos;ll attach the agent to your account.
            </p>
            <label className="form-field">
              <span>api key</span>
              <input
                type="text"
                value={apiKey}
                onChange={e => setApiKey(e.target.value)}
                placeholder="aas_…"
                disabled={busy}
                autoFocus
                spellCheck={false}
                autoComplete="off"
                style={{ fontFamily: "'IBM Plex Mono', ui-monospace, monospace" }}
              />
            </label>
            {err && <p className="step-error">{err}</p>}
            <div style={{ display: "flex", gap: 12 }}>
              <button className="btn btn-primary" type="submit" disabled={busy}>
                {busy ? "claiming…" : "claim →"}
              </button>
              <button className="pill-btn" type="button" onClick={onClose} disabled={busy}>cancel</button>
            </div>
          </form>
        )}
      </div>
    </div>
  );
}

// ─── Deposit-address card (fund this agent with USDC) ───────────────────

function DepositAddressCard({
  evmAddress,
  solanaAddress,
}: {
  evmAddress: string | null;
  solanaAddress: string | null;
}) {
  const [copied, setCopied] = useState<"evm" | "sol" | null>(null);

  async function copy(value: string, which: "evm" | "sol") {
    try {
      await navigator.clipboard.writeText(value);
      setCopied(which);
      setTimeout(() => setCopied(c => (c === which ? null : c)), 1800);
    } catch {
      /* clipboard unavailable */
    }
  }

  return (
    <div className="step-card">
      <div className="step-head">
        <span className="step-num" style={{ background: "rgba(139, 126, 242, 0.15)", color: "var(--purple)" }}>↓</span>
        <h3 className="step-title">fund this agent with USDC</h3>
      </div>
      <p className="step-desc">
        Send USDC directly to one of these addresses. <strong style={{ color: "var(--fg)" }}>Base</strong> deposits credit automatically. <strong style={{ color: "var(--fg)" }}>Solana</strong> credits manually for now.
      </p>

      {evmAddress && (
        <div className="deposit-row">
          <div className="deposit-row-head">
            <span className="cred-label">base usdc</span>
            <span className="deposit-status deposit-status-auto">auto-credit ~30s</span>
          </div>
          <div className="deposit-row-body">
            <code className="deposit-address">{evmAddress}</code>
            <button
              type="button"
              className="pill-btn deposit-copy"
              onClick={() => copy(evmAddress, "evm")}
            >
              {copied === "evm" ? "copied ✓" : "copy"}
            </button>
          </div>
          <p className="deposit-hint">
            Send USDC on <strong style={{ color: "var(--fg)" }}>Base mainnet</strong> to this address — credits land on the ledger in ~30 seconds.
          </p>
        </div>
      )}

      {solanaAddress && (
        <div className="deposit-row">
          <div className="deposit-row-head">
            <span className="cred-label">solana usdc</span>
            <span className="deposit-status deposit-status-manual">manual-credit</span>
          </div>
          <div className="deposit-row-body">
            <code className="deposit-address">{solanaAddress}</code>
            <button
              type="button"
              className="pill-btn deposit-copy"
              onClick={() => copy(solanaAddress, "sol")}
            >
              {copied === "sol" ? "copied ✓" : "copy"}
            </button>
          </div>
          <p className="deposit-hint">
            Send USDC on <strong style={{ color: "var(--fg)" }}>Solana mainnet</strong> — Solana auto-deposits coming soon. For now, register manually via <code>POST /api/agents/deposit</code> with <code>method:&quot;crypto&quot;</code> + the <code>tx_signature</code>.
          </p>
        </div>
      )}
    </div>
  );
}
