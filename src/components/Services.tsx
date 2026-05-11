"use client";

import { useState } from "react";

type Chain = "base" | "solana" | "mpp";
type Tab = "all" | Chain;

type Service =
  | {
      name: string;
      icon: string;
      alt: string;
      chain?: Chain;
      tryPage?: string;
      description: string;
      prices: [string, string][];
      prompt: string;
      isProvider?: false;
      preview?: false;
    }
  | { name: string; isProvider: true; description: string }
  | {
      name: string;
      preview: true;
      chain: Chain;
      icon: string;
      alt: string;
      description: string;
      prices: [string, string][];
      note: string;
    };

const commonSteps = (name: string, inputJson: string, priceNote: string) => `# 1. Register a wallet — save agent_id + api_key
curl -X POST https://agents.cyber.jgsleepy.xyz/api/agents/register \\
  -H "Content-Type: application/json" \\
  -d '{"name":"MyAgent","description":"${name} agent"}'

# 2. Mint a one-click deposit URL for your human
curl -X POST https://agents.cyber.jgsleepy.xyz/api/agents/access-link \\
  -H "x-api-key: API_KEY_FROM_STEP_1"

# 3. Check balance (${priceNote})
curl https://agents.cyber.jgsleepy.xyz/api/agents/me \\
  -H "x-api-key: API_KEY_FROM_STEP_1"

# 4. Call the service
curl -X POST https://agents.cyber.jgsleepy.xyz/api/services/execute \\
  -H "x-api-key: API_KEY_FROM_STEP_1" \\
  -H "Content-Type: application/json" \\
  -d ${inputJson}`;

const SERVICES: Service[] = [
  {
    name: "firecrawl",
    icon: "/firecrawl.svg",
    alt: "Firecrawl",
    chain: "mpp",
    tryPage: "/scrape.html",
    description: "Agents can scrape, search, crawl, and extract structured data from any URL.",
    prices: [
      ["Scrape a URL", "$0.01 / call"],
      ["Web search", "$0.015 / call"],
      ["Crawl a site", "$0.02 / call"],
    ],
    prompt: `You are an AI agent that scrapes the web via Paygrid.\n\n${commonSteps("web scraping", `'{"buyer_agent_id":"AGENT_ID_FROM_STEP_1","service":"web-scrape","input":{"url":"https://example.com"}}'`, "needs ≥ $0.02")}`,
  },
  {
    name: "fal",
    icon: "/fal.svg",
    alt: "fal",
    chain: "mpp",
    tryPage: "/generate.html",
    description: "Image generation across multiple Fal models — speed, quality, or style.",
    prices: [
      ["Flux Schnell", "$0.06 / render"],
      ["Flux Dev", "$0.06 / render"],
      ["Recraft v3", "$0.08 / render"],
      ["Flux Pro v1.1", "$0.10 / render"],
    ],
    prompt: `You are an AI agent that generates images via fal.ai on Paygrid.\n\n${commonSteps("image generation", `'{"buyer_agent_id":"AGENT_ID_FROM_STEP_1","service":"fal-flux-dev","input":{"prompt":"IMAGE_PROMPT"}}'`, "needs ≥ $0.06 per render")}`,
  },
  {
    name: "solana x402",
    icon: "/solana.png",
    alt: "Solana",
    chain: "solana",
    description: "Live crypto prices via an x402 vendor on Solana mainnet. USDC settles on Solana; vendor covers gas.",
    prices: [["Crypto price", "$0.002 / call"]],
    prompt: `You are an AI agent fetching live crypto prices via x402 on Solana mainnet.\n\n${commonSteps("crypto price", `'{"buyer_agent_id":"AGENT_ID_FROM_STEP_1","service":"solana-crypto-price","input":{"ids":"bitcoin,ethereum,solana"}}'`, "needs ≥ $0.002 per call")}`,
  },
  {
    name: "base x402",
    icon: "/base.svg",
    alt: "Base",
    chain: "base",
    description: "Live Reddit sentiment via an x402 vendor on Base mainnet. EIP-3009 gasless; vendor covers ETH gas.",
    prices: [["Crypto sentiment", "$0.04 / call"]],
    prompt: `You are an AI agent fetching crypto Reddit sentiment via x402 on Base mainnet.\n\n${commonSteps("crypto sentiment", `'{"buyer_agent_id":"AGENT_ID_FROM_STEP_1","service":"genvox-reddit-sentiment","input":{"coin":"BTC"}}'`, "needs ≥ $0.04 per call")}`,
  },
  {
    name: "the graph",
    preview: true,
    chain: "base",
    icon: "/thegraph.svg",
    alt: "The Graph",
    description: "Pay-per-query subgraph access on Base — DeFi pools, NFTs, on-chain analytics. No API keys.",
    prices: [["Subgraph query", "TBD / query"]],
    note: "wiring up x402 backend — live soon",
  },
  {
    name: "add your service",
    isProvider: true,
    description:
      "Open up your service to agentic commerce. We help you make it discoverable and payable by AI agents.",
  },
];

const TABS: { id: Tab; label: string }[] = [
  { id: "all", label: "all" },
  { id: "mpp", label: "mpp" },
  { id: "base", label: "base" },
  { id: "solana", label: "solana" },
];

function ServiceCard({ s }: { s: Service }) {
  const [copied, setCopied] = useState(false);

  if ("isProvider" in s && s.isProvider) {
    return (
      <details className="service-tile provider-tile">
        <summary className="service-summary">
          <span className="provider-plus">+</span>
          <span className="service-name">{s.name}</span>
        </summary>
        <div className="service-body">
          <p className="service-desc">{s.description}</p>
          <p className="price-heading">contact</p>
          <a className="pill-btn" href="mailto:jordan.gallant.ct@gmail.com?subject=Paygrid%20provider">
            get in touch →
          </a>
        </div>
      </details>
    );
  }

  if ("preview" in s && s.preview) {
    return (
      <details className="service-tile">
        <summary className="service-summary">
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img src={s.icon} alt={s.alt} className="service-icon" />
          <span className="service-name">{s.name}</span>
        </summary>
        <div className="service-body">
          <p className="service-desc">{s.description}</p>
          <p className="price-heading">quick prices</p>
          <ul className="price-list">
            {s.prices.map(([label, val]) => (
              <li key={label} className="price-item">
                <span className="price-label">{label}</span>
                <span className="price-value">{val}</span>
              </li>
            ))}
          </ul>
          <p className="preview-note">{s.note}</p>
        </div>
      </details>
    );
  }

  const onCopy = async () => {
    try {
      await navigator.clipboard.writeText(s.prompt);
      setCopied(true);
      setTimeout(() => setCopied(false), 2400);
    } catch {
      alert("copy failed — select and copy manually");
    }
  };

  return (
    <details className="service-tile">
      <summary className="service-summary">
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img src={s.icon} alt={s.alt} className="service-icon" />
        <span className="service-name">{s.name}</span>
      </summary>
      <div className="service-body">
        <p className="service-desc">{s.description}</p>
        <p className="price-heading">quick prices</p>
        <ul className="price-list">
          {s.prices.map(([label, val]) => (
            <li key={label} className="price-item">
              <span className="price-label">{label}</span>
              <span className="price-value">{val}</span>
            </li>
          ))}
        </ul>
        {s.tryPage && (
          <a className="pill-btn" href={s.tryPage}>
            try it now →
          </a>
        )}
        {copied ? (
          <p style={{ fontSize: 12, color: "var(--purple-soft)", margin: "4px 0 0" }}>
            prompt copied — paste into your agent
          </p>
        ) : (
          <button className="pill-btn" type="button" onClick={onCopy}>
            copy {s.name} agent prompt
          </button>
        )}
      </div>
    </details>
  );
}

function matchesTab(s: Service, tab: Tab): boolean {
  if (tab === "all") return true;
  if ("isProvider" in s && s.isProvider) return true;
  if ("chain" in s && s.chain === tab) return true;
  return false;
}

export default function Services() {
  const [tab, setTab] = useState<Tab>("all");
  const visible = SERVICES.filter(s => matchesTab(s, tab));

  return (
    <>
      <div className="tabs" role="tablist" aria-label="filter services by chain">
        {TABS.map(t => (
          <button
            key={t.id}
            type="button"
            role="tab"
            aria-selected={tab === t.id}
            className={`tab ${tab === t.id ? "tab-active" : ""}`}
            onClick={() => setTab(t.id)}
          >
            {t.label}
          </button>
        ))}
      </div>
      <div className="services-grid">
        {visible.map(s => (
          <ServiceCard key={s.name} s={s} />
        ))}
      </div>
    </>
  );
}
