/**
 * Shared BYOW (bring-your-own-wallet) types + localStorage + JWT helpers.
 * No React imports — safe to use from server or client modules.
 */

export type ByowChain = "base" | "tempo" | "solana";

export type ByowSession = {
  session_token: string;
  agent_id: string;
  address: string;
  chain: ByowChain;
};

export const BYOW_LS_KEY = "paygrid_byow_session";
export const BYOW_EVENT = "paygrid:byow-connected";
export const BYOW_DISCONNECT_EVENT = "paygrid:byow-disconnected";

export const AGENTS_API =
  (typeof process !== "undefined" && process.env.NEXT_PUBLIC_AGENTS_API_URL) ||
  "https://agents.cyber.jgsleepy.xyz";

export function loadByow(): ByowSession | null {
  if (typeof window === "undefined") return null;
  try {
    const raw = window.localStorage.getItem(BYOW_LS_KEY);
    if (!raw) return null;
    const parsed = JSON.parse(raw) as ByowSession;
    if (!parsed.session_token || !parsed.address || !parsed.chain) return null;
    if (isJwtExpired(parsed.session_token)) {
      window.localStorage.removeItem(BYOW_LS_KEY);
      return null;
    }
    return parsed;
  } catch {
    return null;
  }
}

export function saveByow(s: ByowSession) {
  if (typeof window === "undefined") return;
  window.localStorage.setItem(BYOW_LS_KEY, JSON.stringify(s));
  window.dispatchEvent(new CustomEvent(BYOW_EVENT, { detail: s }));
}

export function clearByow() {
  if (typeof window === "undefined") return;
  window.localStorage.removeItem(BYOW_LS_KEY);
  window.dispatchEvent(new CustomEvent(BYOW_DISCONNECT_EVENT));
}

export function isJwtExpired(token: string): boolean {
  try {
    const parts = token.split(".");
    if (parts.length !== 3) return false;
    const payload = JSON.parse(
      atob(parts[1].replace(/-/g, "+").replace(/_/g, "/"))
    ) as { exp?: number };
    if (typeof payload.exp !== "number") return false;
    return payload.exp * 1000 < Date.now();
  } catch {
    return false;
  }
}

export function shortAddr(addr: string): string {
  if (!addr) return "";
  if (addr.length < 12) return addr;
  return `${addr.slice(0, 6)}…${addr.slice(-4)}`;
}
