"use client";

import { useEffect, useState } from "react";

const API = "https://agents.cyber.jgsleepy.xyz";

type Stats = {
  agents: number;
  services: number;
  calls_24h: number;
  volume_usd: number;
};

function CountUp({ value, duration = 1200, decimals = 0, prefix = "" }: { value: number; duration?: number; decimals?: number; prefix?: string }) {
  const [v, setV] = useState(0);
  useEffect(() => {
    let raf: number;
    const start = performance.now();
    const from = 0;
    const to = value;
    const tick = (t: number) => {
      const p = Math.min(1, (t - start) / duration);
      const eased = 1 - Math.pow(1 - p, 3);
      setV(from + (to - from) * eased);
      if (p < 1) raf = requestAnimationFrame(tick);
    };
    raf = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(raf);
  }, [value, duration]);
  return <>{prefix}{v.toFixed(decimals).replace(/\B(?=(\d{3})+(?!\d))/g, ",")}</>;
}

export default function StatsRow() {
  const [stats, setStats] = useState<Stats | null>(null);

  useEffect(() => {
    let cancelled = false;
    const load = async () => {
      try {
        const r = await fetch(`${API}/api/stats`, { cache: "no-store" });
        if (!r.ok) return;
        const d = (await r.json()) as Stats;
        if (!cancelled) setStats(d);
      } catch { /* ignore */ }
    };
    load();
    const id = setInterval(load, 30_000);
    return () => { cancelled = true; clearInterval(id); };
  }, []);

  return (
    <div className="stats-row">
      <Stat label="services" value={stats?.services} />
      <Stat label="agents" value={stats?.agents} />
      <Stat label="calls · 24h" value={stats?.calls_24h} />
      <Stat label="volume · all time" value={stats?.volume_usd} prefix="$" decimals={2} />
    </div>
  );
}

function Stat({ label, value, prefix = "", decimals = 0 }: { label: string; value: number | undefined; prefix?: string; decimals?: number }) {
  return (
    <div className="stat-cell">
      <div className="stat-value">
        {value === undefined ? <span className="stat-skeleton">—</span> : <CountUp value={value} prefix={prefix} decimals={decimals} />}
      </div>
      <div className="stat-label">{label}</div>
    </div>
  );
}
