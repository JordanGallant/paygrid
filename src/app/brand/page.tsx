import type { Metadata } from "next";

export const metadata: Metadata = {
  title: "paygrid · brand kit",
  description:
    "Logos, colours, typography, and voice for paygrid — the agent payment grid. Press, partners, and creators welcome to use these assets.",
};

const PALETTE = [
  { name: "purple", hex: "#7c3aed", text: "#ffffff", note: "primary accent" },
  { name: "purple-dark", hex: "#4a18ad", text: "#ffffff", note: "depth / gradient" },
  { name: "purple-soft", hex: "#a599ff", text: "#0a0814", note: "highlight on dark" },
  { name: "ink", hex: "#10101a", text: "#ffffff", note: "background" },
  { name: "fg", hex: "#f5f5fa", text: "#10101a", note: "primary text on dark" },
  { name: "fg-muted", hex: "#a6a0cc", text: "#10101a", note: "secondary text" },
];

const PFPS = [
  { id: "01-white",    label: "white" },
  { id: "02-black",    label: "black" },
  { id: "03-purple",   label: "purple" },
  { id: "04-glow",     label: "radial glow" },
  { id: "05-cream",    label: "cream / warm" },
  { id: "06-gradient", label: "gradient" },
];

const HEADERS = [
  { id: "01-dark",     label: "dark" },
  { id: "02-glow",     label: "purple glow" },
  { id: "03-white",    label: "minimalist" },
  { id: "04-terminal", label: "terminal" },
];

export default function BrandPage() {
  return (
    <div className="page brand-page">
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

      <section className="hero" style={{ paddingBottom: 24 }}>
        <p className="hero-kicker">brand kit</p>
        <h1 className="hero-title">paygrid · <em>brand assets.</em></h1>
        <p className="hero-sub">
          Logos, colours, typography, and voice — for press, partners, and anyone
          building on top of paygrid. All assets free to use; please don't
          modify the wordmark or invader silhouette.
        </p>
      </section>

      {/* Logos */}
      <section className="section brand-section" id="logos">
        <div className="section-head">
          <span className="kicker">logos</span>
          <h2 className="section-title">the invader.</h2>
          <p className="section-sub">
            The pixel-invader is the brand mark. Use the dark variant on light
            backgrounds, the light variant on dark backgrounds.
          </p>
        </div>
        <div className="brand-grid">
          <BrandTile bg="#ffffff" download="/brand/logo/invader-dark.png" filename="invader-dark.png">
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img src="/brand/logo/invader-dark.png" alt="paygrid invader, dark variant" style={{ width: 96, height: 96 }} />
          </BrandTile>
          <BrandTile bg="#10101a" download="/brand/logo/invader-light.png" filename="invader-light.png">
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img src="/brand/logo/invader-light.png" alt="paygrid invader, light variant" style={{ width: 96, height: 96 }} />
          </BrandTile>
          <BrandTile bg="#7c3aed" download="/brand/logo/invader-light.png" filename="invader-light.png">
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img src="/brand/logo/invader-light.png" alt="paygrid invader on purple" style={{ width: 96, height: 96 }} />
          </BrandTile>
        </div>
      </section>

      {/* Colours */}
      <section className="section brand-section" id="colours">
        <div className="section-head">
          <span className="kicker">colours</span>
          <h2 className="section-title">the palette.</h2>
        </div>
        <div className="brand-grid">
          {PALETTE.map((c) => (
            <div key={c.name} className="swatch" style={{ background: c.hex, color: c.text }}>
              <div className="swatch-name">{c.name}</div>
              <div className="swatch-hex">{c.hex.toUpperCase()}</div>
              <div className="swatch-note">{c.note}</div>
            </div>
          ))}
        </div>
      </section>

      {/* Typography */}
      <section className="section brand-section" id="type">
        <div className="section-head">
          <span className="kicker">typography</span>
          <h2 className="section-title">the type.</h2>
        </div>
        <div className="type-grid">
          <div className="type-card">
            <div className="type-spec">Space Grotesk · 300/400/500/600/700</div>
            <div className="type-sample" style={{ fontFamily: "'Space Grotesk', system-ui, sans-serif" }}>
              <div style={{ fontSize: 48, fontWeight: 700, letterSpacing: "-0.02em" }}>The agent payment grid</div>
              <div style={{ fontSize: 20, fontWeight: 400, color: "var(--fg-muted)" }}>Body text. Used for headlines, body, navigation.</div>
            </div>
            <div className="type-link">
              <a href="https://fonts.google.com/specimen/Space+Grotesk" target="_blank" rel="noreferrer">
                Google Fonts ↗
              </a>
            </div>
          </div>
          <div className="type-card">
            <div className="type-spec">IBM Plex Mono · 400/500</div>
            <div className="type-sample" style={{ fontFamily: "'IBM Plex Mono', ui-monospace, monospace" }}>
              <div style={{ fontSize: 16, fontWeight: 500 }}>$ npx join-paygrid</div>
              <div style={{ fontSize: 14, color: "var(--fg-muted)" }}>{"// agent.fc7a paid $0.06 → fal-flux-dev · 2s ago"}</div>
            </div>
            <div className="type-link">
              <a href="https://fonts.google.com/specimen/IBM+Plex+Mono" target="_blank" rel="noreferrer">
                Google Fonts ↗
              </a>
            </div>
          </div>
        </div>
      </section>

      {/* Avatars */}
      <section className="section brand-section" id="pfp">
        <div className="section-head">
          <span className="kicker">avatars</span>
          <h2 className="section-title">profile pictures.</h2>
          <p className="section-sub">400×400. Twitter / X / Bluesky / Farcaster ready.</p>
        </div>
        <div className="brand-grid">
          {PFPS.map((p) => (
            <BrandTile key={p.id} bg="transparent" download={`/brand/pfp/pfp-${p.id}.png`} filename={`paygrid-pfp-${p.id}.png`}>
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img src={`/brand/pfp/pfp-${p.id}.png`} alt={`paygrid pfp — ${p.label}`} style={{ width: 140, height: 140, borderRadius: "50%" }} />
              <div className="brand-tile-label">{p.label}</div>
            </BrandTile>
          ))}
        </div>
      </section>

      {/* Headers / banners */}
      <section className="section brand-section" id="headers">
        <div className="section-head">
          <span className="kicker">banners</span>
          <h2 className="section-title">social headers.</h2>
          <p className="section-sub">1500×500. Twitter / X header dimensions.</p>
        </div>
        <div className="header-stack">
          {HEADERS.map((h) => (
            <a
              key={h.id}
              className="header-tile"
              href={`/brand/header/header-${h.id}.png`}
              download={`paygrid-header-${h.id}.png`}
            >
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img src={`/brand/header/header-${h.id}.png`} alt={`paygrid header — ${h.label}`} />
              <div className="header-tile-meta">
                <span>{h.label}</span>
                <span className="header-tile-dl">↓ download</span>
              </div>
            </a>
          ))}
        </div>
      </section>

      {/* Voice */}
      <section className="section brand-section" id="voice">
        <div className="section-head">
          <span className="kicker">voice</span>
          <h2 className="section-title">how we sound.</h2>
        </div>
        <div className="voice-grid">
          <div className="voice-card">
            <h3>calm utility</h3>
            <p>
              Plain words, lowercase, short sentences. The product carries the wit; the
              copy doesn&apos;t need to perform.
            </p>
          </div>
          <div className="voice-card">
            <h3>specific over abstract</h3>
            <p>
              <em>&quot;agent paid $0.06 to Fal in 2s&quot;</em> beats <em>&quot;decentralized AI marketplace.&quot;</em>{" "}
              Receipts and numbers, not adjectives.
            </p>
          </div>
          <div className="voice-card">
            <h3>respect the reader</h3>
            <p>
              Devs. We assume Stripe and USDC are familiar; we don&apos;t over-explain x402 or
              ATAs. Linkout when depth is needed.
            </p>
          </div>
        </div>
      </section>

      {/* Press contact */}
      <section className="section brand-section">
        <div className="soon-card" style={{ background: "rgba(124,58,237,0.06)" }}>
          <span className="soon-badge">contact</span>
          <h2 className="soon-title">press, partnerships, integrations.</h2>
          <p className="soon-body">
            Working on a story, podcast, or paid integration? Get in touch.
          </p>
          <p className="soon-cta">
            <a href="mailto:jordan.gallant.ct@gmail.com?subject=Paygrid%20press">
              jordan.gallant.ct@gmail.com
            </a>
          </p>
        </div>
      </section>

      <footer className="ft">
        <span>
          paygrid · CyberTwin 2026 ·{" "}
          <a href="/tos">terms</a>{" "}·{" "}
          <a href="/privacy">privacy</a>{" "}·{" "}
          <a href="/pitch.html">deck</a>{" "}·{" "}
          <a href="https://x.com/0xJordanG" target="_blank" rel="noreferrer">@0xJordanG</a>
        </span>
      </footer>

      {/* Inline styles scoped to /brand */}
      <style>{`
        .brand-page .brand-section { padding-top: 24px; padding-bottom: 24px; }
        .brand-page .brand-grid {
          display: grid;
          grid-template-columns: repeat(auto-fit, minmax(180px, 1fr));
          gap: 14px;
          margin-top: 16px;
        }
        .brand-page .brand-tile {
          position: relative;
          aspect-ratio: 1 / 1;
          border-radius: var(--radius-md, 14px);
          display: flex;
          flex-direction: column;
          align-items: center;
          justify-content: center;
          gap: 8px;
          border: 1px solid rgba(255,255,255,0.06);
          overflow: hidden;
          text-decoration: none;
          color: inherit;
          transition: transform 0.15s ease;
        }
        .brand-page .brand-tile:hover { transform: translateY(-2px); }
        .brand-page .brand-tile-label {
          font-size: 12px;
          color: var(--fg-faint, #6b6680);
          text-transform: uppercase;
          letter-spacing: 0.08em;
        }
        .brand-page .brand-tile-dl {
          position: absolute;
          bottom: 8px;
          right: 10px;
          font-size: 11px;
          color: var(--fg-muted);
          opacity: 0;
          transition: opacity 0.15s;
        }
        .brand-page .brand-tile:hover .brand-tile-dl { opacity: 1; }
        .brand-page .swatch {
          aspect-ratio: 1.4 / 1;
          padding: 16px;
          border-radius: var(--radius-md, 14px);
          display: flex;
          flex-direction: column;
          justify-content: flex-end;
          gap: 4px;
          font-family: var(--font-mono), 'IBM Plex Mono', monospace;
          font-size: 13px;
        }
        .brand-page .swatch-name { font-weight: 600; }
        .brand-page .swatch-hex { font-family: var(--font-mono), 'IBM Plex Mono', monospace; opacity: 0.85; }
        .brand-page .swatch-note { font-size: 11px; opacity: 0.7; text-transform: uppercase; letter-spacing: 0.06em; }
        .brand-page .type-grid {
          display: grid;
          grid-template-columns: repeat(auto-fit, minmax(380px, 1fr));
          gap: 14px;
          margin-top: 16px;
        }
        .brand-page .type-card {
          padding: 24px;
          border-radius: var(--radius-md, 14px);
          background: rgba(18,16,31,0.55);
          border: 1px solid rgba(139,126,242,0.12);
        }
        .brand-page .type-spec {
          font-size: 11px;
          color: var(--fg-faint);
          text-transform: uppercase;
          letter-spacing: 0.08em;
          margin-bottom: 16px;
          font-family: var(--font-mono), 'IBM Plex Mono', monospace;
        }
        .brand-page .type-sample > div + div { margin-top: 12px; }
        .brand-page .type-link {
          margin-top: 16px;
          font-size: 13px;
        }
        .brand-page .type-link a { color: var(--purple-soft); text-decoration: none; }
        .brand-page .header-stack {
          display: flex;
          flex-direction: column;
          gap: 14px;
          margin-top: 16px;
        }
        .brand-page .header-tile {
          display: block;
          border-radius: var(--radius-md, 14px);
          overflow: hidden;
          border: 1px solid rgba(255,255,255,0.06);
          background: #000;
          text-decoration: none;
          color: inherit;
          position: relative;
        }
        .brand-page .header-tile img {
          width: 100%;
          height: auto;
          display: block;
        }
        .brand-page .header-tile-meta {
          position: absolute;
          bottom: 8px; right: 12px;
          background: rgba(10,8,20,0.7);
          backdrop-filter: blur(6px);
          padding: 4px 10px;
          border-radius: 999px;
          font-size: 12px;
          display: inline-flex;
          gap: 12px;
          align-items: center;
        }
        .brand-page .header-tile-dl {
          color: var(--purple-soft);
          font-family: var(--font-mono), 'IBM Plex Mono', monospace;
          font-size: 11px;
        }
        .brand-page .voice-grid {
          display: grid;
          grid-template-columns: repeat(auto-fit, minmax(260px, 1fr));
          gap: 14px;
          margin-top: 16px;
        }
        .brand-page .voice-card {
          padding: 20px;
          border-radius: var(--radius-md, 14px);
          background: rgba(18,16,31,0.55);
          border: 1px solid rgba(139,126,242,0.12);
        }
        .brand-page .voice-card h3 {
          font-size: 13px;
          font-weight: 600;
          margin: 0 0 8px;
          text-transform: uppercase;
          letter-spacing: 0.06em;
          color: var(--purple-soft);
        }
        .brand-page .voice-card p {
          margin: 0;
          font-size: 14px;
          color: var(--fg-muted);
          line-height: 1.6;
        }
      `}</style>
    </div>
  );
}

function BrandTile({
  bg,
  children,
  download,
  filename,
}: {
  bg: string;
  children: React.ReactNode;
  download: string;
  filename: string;
}) {
  return (
    <a className="brand-tile" href={download} download={filename} style={{ background: bg }}>
      {children}
      <span className="brand-tile-dl">↓ {filename}</span>
    </a>
  );
}
