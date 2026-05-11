"use client";

/**
 * PermitModal — Phase B platform-as-customer services (Fal MPP, OpenAI wrapped, etc.).
 *
 * Flow:
 *   1. POST /api/services/execute → 402 with permit challenge
 *      (typed_data for EVM, unsigned_tx base64 for Solana)
 *   2. User signs (EVM: signTypedData; Solana: signTransaction)
 *   3. POST again with X-Permit-Signature + body.challenge → settle on-chain,
 *      call upstream service, return result
 */

import { useState, useEffect } from "react";
import { useSignTypedData } from "wagmi";
import { useWallet } from "@solana/wallet-adapter-react";
import { Transaction } from "@solana/web3.js";
import { AGENTS_API, ByowSession } from "@/lib/byow";

export type PermitService = {
  slug: string;
  name: string;
  priceUsd: number;
  feeUsd: number;
};

type EvmChallenge = {
  id: string;
  chain: "base" | "tempo";
  expires_at: number;
  typed_data: {
    domain: Record<string, unknown>;
    types: Record<string, { name: string; type: string }[]>;
    primaryType: string;
    message: Record<string, unknown>;
  };
  authorization_hex: string;
};

type SolChallenge = {
  id: string;
  chain: "solana";
  unsigned_tx: string;
  expires_at: number;
  recent_blockhash: string;
  signer: string;
  amount_minor: string;
};

type Challenge = EvmChallenge | SolChallenge;

export default function PermitModal({
  service,
  session,
  input,
  onClose,
}: {
  service: PermitService;
  session: ByowSession;
  input: Record<string, unknown>;
  onClose: () => void;
}) {
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [challenge, setChallenge] = useState<Challenge | null>(null);
  const [result, setResult] = useState<{
    tx?: string;
    explorer?: string;
    output?: unknown;
  } | null>(null);
  const [secondsLeft, setSecondsLeft] = useState<number | null>(null);

  const { signTypedDataAsync } = useSignTypedData();
  const sol = useWallet();

  // Step 1: fetch challenge
  useEffect(() => {
    let cancelled = false;
    (async () => {
      setBusy(true);
      setError(null);
      try {
        const r = await fetch(`${AGENTS_API}/api/services/execute`, {
          method: "POST",
          headers: {
            "Content-Type": "application/json",
            Authorization: `Bearer ${session.session_token}`,
            "X-Wallet-Address": session.address,
            "X-Wallet-Chain": session.chain,
          },
          body: JSON.stringify({ service: service.slug, input }),
        });
        const data = await r.json();
        if (cancelled) return;
        if (r.status !== 402)
          throw new Error(
            data.error || `expected 402 permit challenge, got ${r.status}`,
          );
        setChallenge(data as Challenge);
      } catch (e: unknown) {
        if (!cancelled) setError(e instanceof Error ? e.message : String(e));
      } finally {
        if (!cancelled) setBusy(false);
      }
    })();
    return () => {
      cancelled = true;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [service.slug, session.address, session.chain]);

  // Countdown
  useEffect(() => {
    if (!challenge?.expires_at) return;
    const tick = () => {
      const s = Math.max(
        0,
        Math.floor(challenge.expires_at - Date.now() / 1000),
      );
      setSecondsLeft(s);
    };
    tick();
    const id = setInterval(tick, 1000);
    return () => clearInterval(id);
  }, [challenge]);

  async function signAndSettle() {
    if (!challenge) return;
    setBusy(true);
    setError(null);
    try {
      let permitSignature: string | null = null;
      let signedTxB64: string | null = null;

      if (challenge.chain === "solana") {
        if (!sol.signTransaction)
          throw new Error("solana wallet does not support signTransaction");
        const txBytes = Uint8Array.from(atob(challenge.unsigned_tx), (c) =>
          c.charCodeAt(0),
        );
        const tx = Transaction.from(txBytes);
        const signed = await sol.signTransaction(tx);
        signedTxB64 = btoa(
          String.fromCharCode(
            ...signed.serialize({ requireAllSignatures: false }),
          ),
        );
      } else {
        const td = challenge.typed_data;
        // The backend issues the typed-data shape at runtime; static typing isn't
        // useful here. Cast through unknown so wagmi's strict generics don't reject.
        permitSignature = await signTypedDataAsync(
          {
            domain: td.domain,
            types: td.types,
            primaryType: td.primaryType,
            message: td.message,
          } as unknown as Parameters<typeof signTypedDataAsync>[0],
        );
      }

      const headers: Record<string, string> = {
        "Content-Type": "application/json",
        Authorization: `Bearer ${session.session_token}`,
        "X-Wallet-Address": session.address,
        "X-Wallet-Chain": session.chain,
      };
      if (permitSignature) headers["X-Permit-Signature"] = permitSignature;

      const r = await fetch(`${AGENTS_API}/api/services/execute`, {
        method: "POST",
        headers,
        body: JSON.stringify({
          service: service.slug,
          input,
          challenge_id: challenge.id,
          challenge,
          ...(signedTxB64 ? { signed_tx: signedTxB64 } : {}),
        }),
      });
      const data = await r.json();
      if (!r.ok) throw new Error(data.error || "settlement failed");
      setResult({
        tx: data.tx_hash,
        explorer: data.explorer_url,
        output: data.output,
      });
    } catch (e: unknown) {
      setError(e instanceof Error ? e.message : String(e));
    } finally {
      setBusy(false);
    }
  }

  const total = service.priceUsd + service.feeUsd;

  return (
    <div
      className="modal-backdrop"
      role="dialog"
      aria-modal="true"
      onClick={onClose}
    >
      <div className="modal-card" onClick={(e) => e.stopPropagation()}>
        <div className="modal-head">
          <h3 className="step-title" style={{ fontSize: 18 }}>
            {service.name}
          </h3>
          <button
            type="button"
            className="modal-close"
            aria-label="close"
            onClick={onClose}
          >
            ×
          </button>
        </div>
        <div className="modal-body">
          {!result && (
            <>
              <ul className="price-list">
                <li className="price-item">
                  <span className="price-label">service cost</span>
                  <span className="price-value">
                    ${service.priceUsd.toFixed(4)}
                  </span>
                </li>
                <li className="price-item">
                  <span className="price-label">platform fee</span>
                  <span className="price-value">${service.feeUsd.toFixed(4)}</span>
                </li>
                <li className="price-item">
                  <span className="price-label">
                    <strong>total</strong>
                  </span>
                  <span className="price-value">
                    <strong>${total.toFixed(4)}</strong>
                  </span>
                </li>
              </ul>
              <p className="step-desc">
                You sign a single-use permit. Paygrid pulls ${total.toFixed(4)}{" "}
                USDC, immediately pays the upstream provider, keeps the fee. If
                the upstream fails, the full amount is refunded automatically.
              </p>
              {secondsLeft !== null && challenge && (
                <p
                  className="step-desc"
                  style={{ fontSize: 12, color: "var(--fg-faint)" }}
                >
                  permit expires in {Math.floor(secondsLeft / 60)}:
                  {String(secondsLeft % 60).padStart(2, "0")}
                </p>
              )}
              {error && <p className="step-error">{error}</p>}
              <div style={{ display: "flex", gap: 12 }}>
                <button
                  className="btn btn-primary"
                  type="button"
                  onClick={signAndSettle}
                  disabled={busy || !challenge}
                >
                  {busy ? "signing…" : "sign permit"}
                </button>
                <button
                  className="pill-btn"
                  type="button"
                  onClick={onClose}
                  disabled={busy}
                >
                  cancel
                </button>
              </div>
            </>
          )}
          {result && (
            <>
              <p className="step-desc">
                <strong style={{ color: "var(--purple-soft)" }}>settled.</strong>
              </p>
              {result.tx && (
                <p className="step-desc">
                  tx:{" "}
                  <a
                    className="inline-link"
                    href={result.explorer || "#"}
                    target="_blank"
                    rel="noreferrer"
                  >
                    {result.tx.slice(0, 18)}…
                  </a>
                </p>
              )}
              {result.output != null && (
                <pre
                  style={{
                    maxHeight: 220,
                    overflow: "auto",
                    background: "rgba(255,255,255,0.04)",
                    padding: 12,
                    borderRadius: 8,
                    fontSize: 12,
                  }}
                >
                  {JSON.stringify(result.output, null, 2)}
                </pre>
              )}
              <button className="pill-btn" type="button" onClick={onClose}>
                close
              </button>
            </>
          )}
        </div>
      </div>
    </div>
  );
}
