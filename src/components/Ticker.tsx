"use client";

import { useEffect, useState } from "react";

const API = "https://agents.cyber.jgsleepy.xyz";

type Event = {
  kind: string;
  agent_prefix: string;
  service: string | null;
  amount_usd: number;
  ago_seconds: number;
};

function ago(s: number): string {
  if (s < 5) return "just now";
  if (s < 60) return `${s}s ago`;
  const m = Math.floor(s / 60);
  if (m < 60) return `${m}m ago`;
  const h = Math.floor(m / 60);
  if (h < 24) return `${h}h ago`;
  return `${Math.floor(h / 24)}d ago`;
}

function format(e: Event): string {
  if (e.kind === "service_payment") {
    return `agent ${e.agent_prefix} paid $${e.amount_usd.toFixed(4)} → ${e.service}`;
  }
  if (e.kind === "deposit") {
    return `agent ${e.agent_prefix} funded with $${e.amount_usd.toFixed(2)}`;
  }
  return `${e.kind} · agent ${e.agent_prefix} · $${e.amount_usd.toFixed(4)}`;
}

export default function Ticker() {
  const [events, setEvents] = useState<Event[]>([]);

  useEffect(() => {
    let cancelled = false;
    const load = async () => {
      try {
        const r = await fetch(`${API}/api/feed?limit=30`, { cache: "no-store" });
        if (!r.ok) return;
        const d = (await r.json()) as { events: Event[] };
        if (!cancelled) setEvents(d.events);
      } catch { /* ignore */ }
    };
    load();
    const id = setInterval(load, 12_000);
    return () => { cancelled = true; clearInterval(id); };
  }, []);

  if (events.length === 0) return null;

  // Duplicate the list so the marquee loops smoothly
  const items = [...events, ...events];

  return (
    <div className="ticker" aria-label="live agent activity">
      <div className="ticker-track">
        {items.map((e, i) => (
          <span className="ticker-item" key={`${i}-${e.agent_prefix}-${e.ago_seconds}`}>
            <span className="ticker-dot" /> {format(e)} <span className="ticker-ago">· {ago(e.ago_seconds)}</span>
          </span>
        ))}
      </div>
    </div>
  );
}
