"use client";

/**
 * WalletConnect — modal with EVM + Solana tabs. After wallet connects:
 *   1. GET /api/auth/wallet-connect?address=...&chain=... → message + nonce
 *   2. Wallet signs the message
 *   3. POST /api/auth/wallet-connect → session_token
 *   4. Persist session in localStorage, broadcast `paygrid:byow-connected`
 */

import { useEffect, useState, useCallback } from "react";
import { useAccount, useDisconnect, useSignMessage } from "wagmi";
import { ConnectButton } from "@rainbow-me/rainbowkit";
import { useWallet } from "@solana/wallet-adapter-react";
import { WalletMultiButton } from "@solana/wallet-adapter-react-ui";
import {
  AGENTS_API,
  ByowChain,
  ByowSession,
  clearByow,
  loadByow,
  saveByow,
  shortAddr,
} from "@/lib/byow";

type Tab = "evm" | "solana";

export default function WalletConnect() {
  const [open, setOpen] = useState(false);
  const [tab, setTab] = useState<Tab>("evm");
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const [session, setSession] = useState<ByowSession | null>(null);

  useEffect(() => {
    setSession(loadByow());
    const onConnect = () => setSession(loadByow());
    const onDisconnect = () => setSession(null);
    window.addEventListener("paygrid:byow-connected", onConnect);
    window.addEventListener("paygrid:byow-disconnected", onDisconnect);
    return () => {
      window.removeEventListener("paygrid:byow-connected", onConnect);
      window.removeEventListener("paygrid:byow-disconnected", onDisconnect);
    };
  }, []);

  const evm = useAccount();
  const { disconnect: evmDisconnect } = useDisconnect();
  const { signMessageAsync } = useSignMessage();
  const sol = useWallet();

  const evmAuth = useCallback(
    async (chain: ByowChain) => {
      if (!evm.address) return;
      setBusy(true);
      setError(null);
      try {
        const nonceR = await fetch(
          `${AGENTS_API}/api/auth/wallet-connect?address=${evm.address}&chain=${chain}`,
        );
        const nonceData = await nonceR.json();
        if (!nonceR.ok)
          throw new Error(nonceData.error || "could not fetch nonce");
        const { message } = nonceData as { nonce: string; message: string };

        const signature = await signMessageAsync({ message });

        const verifyR = await fetch(`${AGENTS_API}/api/auth/wallet-connect`, {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            message,
            signature,
            address: evm.address,
            chain,
          }),
        });
        const verifyData = await verifyR.json();
        if (!verifyR.ok) throw new Error(verifyData.error || "verify failed");

        const next: ByowSession = {
          session_token: verifyData.session_token,
          agent_id: verifyData.agent_id,
          address: verifyData.address,
          chain: verifyData.chain,
        };
        saveByow(next);
        setSession(next);
        setOpen(false);
      } catch (e: unknown) {
        setError(e instanceof Error ? e.message : String(e));
      } finally {
        setBusy(false);
      }
    },
    [evm.address, signMessageAsync],
  );

  const solanaAuth = useCallback(async () => {
    if (!sol.publicKey || !sol.signMessage) {
      setError("solana wallet does not support signMessage");
      return;
    }
    setBusy(true);
    setError(null);
    try {
      const address = sol.publicKey.toBase58();
      const nonceR = await fetch(
        `${AGENTS_API}/api/auth/wallet-connect?address=${address}&chain=solana`,
      );
      const nonceData = await nonceR.json();
      if (!nonceR.ok) throw new Error(nonceData.error || "could not fetch nonce");
      const { message } = nonceData as { nonce: string; message: string };

      const sigBytes = await sol.signMessage(new TextEncoder().encode(message));
      const signature = btoa(String.fromCharCode(...sigBytes));

      const verifyR = await fetch(`${AGENTS_API}/api/auth/wallet-connect`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ message, signature, address, chain: "solana" }),
      });
      const verifyData = await verifyR.json();
      if (!verifyR.ok) throw new Error(verifyData.error || "verify failed");

      const next: ByowSession = {
        session_token: verifyData.session_token,
        agent_id: verifyData.agent_id,
        address: verifyData.address,
        chain: "solana",
      };
      saveByow(next);
      setSession(next);
      setOpen(false);
    } catch (e: unknown) {
      setError(e instanceof Error ? e.message : String(e));
    } finally {
      setBusy(false);
    }
  }, [sol]);

  async function disconnect() {
    clearByow();
    setSession(null);
    try {
      evmDisconnect();
    } catch {
      /* ignore */
    }
    try {
      await sol.disconnect();
    } catch {
      /* ignore */
    }
  }

  if (session) {
    return (
      <span className="byow-pill">
        <span className="byow-pill-chain">{session.chain}</span>
        <code className="byow-pill-addr">{shortAddr(session.address)}</code>
        <button
          type="button"
          className="pill-btn"
          onClick={disconnect}
          aria-label="sign out of wallet"
        >
          sign out
        </button>
      </span>
    );
  }

  return (
    <>
      <button
        type="button"
        className="btn btn-primary"
        onClick={() => setOpen(true)}
      >
        connect wallet
      </button>

      {open && (
        <div
          className="modal-backdrop"
          role="dialog"
          aria-modal="true"
          aria-label="connect wallet"
          onClick={() => setOpen(false)}
        >
          <div className="modal-card" onClick={(e) => e.stopPropagation()}>
            <div className="modal-head">
              <h3 className="step-title" style={{ fontSize: 18 }}>
                connect wallet
              </h3>
              <button
                type="button"
                className="modal-close"
                aria-label="close"
                onClick={() => setOpen(false)}
              >
                ×
              </button>
            </div>
            <div className="modal-tabs">
              <button
                type="button"
                className={`modal-tab ${tab === "evm" ? "modal-tab-active" : ""}`}
                onClick={() => setTab("evm")}
              >
                EVM (Base / Tempo)
              </button>
              <button
                type="button"
                className={`modal-tab ${tab === "solana" ? "modal-tab-active" : ""}`}
                onClick={() => setTab("solana")}
              >
                Solana
              </button>
            </div>

            <div className="modal-body">
              {tab === "evm" ? (
                <>
                  <p className="step-desc">
                    Connect MetaMask, Rabby, Coinbase Wallet, or any
                    WalletConnect-compatible wallet. After connecting, sign a
                    one-time message — no gas, no deposit.
                  </p>
                  <div
                    style={{
                      display: "flex",
                      justifyContent: "center",
                      padding: "8px 0",
                    }}
                  >
                    <ConnectButton chainStatus="icon" showBalance={false} />
                  </div>
                  {evm.address && (
                    <div
                      style={{
                        display: "flex",
                        flexDirection: "column",
                        gap: 8,
                        marginTop: 12,
                      }}
                    >
                      <button
                        type="button"
                        className="btn btn-primary"
                        onClick={() => evmAuth("base")}
                        disabled={busy}
                      >
                        {busy ? "signing…" : "sign in on Base"}
                      </button>
                      <button
                        type="button"
                        className="pill-btn"
                        onClick={() => evmAuth("tempo")}
                        disabled={busy}
                      >
                        sign in on Tempo
                      </button>
                    </div>
                  )}
                </>
              ) : (
                <>
                  <p className="step-desc">
                    Connect Phantom or Solflare. After connecting, sign a
                    one-time message — no gas, no deposit.
                  </p>
                  <div
                    style={{
                      display: "flex",
                      justifyContent: "center",
                      padding: "8px 0",
                    }}
                  >
                    <WalletMultiButton />
                  </div>
                  {sol.publicKey && (
                    <button
                      type="button"
                      className="btn btn-primary"
                      onClick={solanaAuth}
                      disabled={busy}
                      style={{ marginTop: 12 }}
                    >
                      {busy ? "signing…" : "sign in on Solana"}
                    </button>
                  )}
                </>
              )}

              {error && (
                <p className="step-error" style={{ marginTop: 12 }}>
                  {error}
                </p>
              )}
              <p
                className="step-desc"
                style={{
                  marginTop: 16,
                  fontSize: 12,
                  color: "var(--fg-faint)",
                }}
              >
                Paygrid never holds your funds. You sign per call; transfers go
                directly from your wallet.
              </p>
            </div>
          </div>
        </div>
      )}
    </>
  );
}
