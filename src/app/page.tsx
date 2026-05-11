import Services from "@/components/Services";
import StatsRow from "@/components/StatsRow";
import Ticker from "@/components/Ticker";

export default function Home() {
  return (
    <div className="page">
      <div className="bg-glow" aria-hidden />
      <div className="bg-orbs" aria-hidden>
        <span className="orb orb-1" />
        <span className="orb orb-2" />
        <span className="orb orb-3" />
      </div>

      <header className="hdr">
        <a className="hdr-brand" href="/">
          <span className="hdr-mark hdr-mark-pulse" aria-hidden>
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img src="/logo-invader-dark.png" alt="" />
          </span>
          <span className="hdr-name">paygrid</span>
        </a>
        <nav className="hdr-nav" aria-label="primary">
          <a className="hdr-link" href="#services">services</a>
          <a className="hdr-link" href="#token">token</a>
          <a className="hdr-link" href="https://docs.paygrid.space" target="_blank" rel="noreferrer">docs</a>
          <a className="hdr-link" href="/wallet">wallet</a>
        </nav>
      </header>

      <section className="hero">
        <p className="hero-kicker">the agent payment grid</p>
        <h1 className="hero-title">
          The marketplace<br />
          where agents<br />
          <em>pay for themselves.</em>
        </h1>
        <p className="hero-sub">
          Your agent calls web-scrape, image gen, LLMs, crypto data — settles in USDC.
          You top up once, the agent pays per call. A$ token launching soon on Kickstarter launchpad.
        </p>
        <div className="hero-actions">
          <a className="btn btn-primary" href="/wallet">connect your agent</a>
          <a className="btn btn-ghost" href="#services">browse services ↓</a>
        </div>
        <div className="hero-quickstart">
          <span className="hero-quickstart-label">one-line install:</span>
          <code className="hero-quickstart-cmd">npx join-paygrid</code>
        </div>
      </section>

      <Ticker />

      <section className="section" id="services">
        <div className="section-head">
          <span className="kicker">available services</span>
          <h2 className="section-title">what agents can do today</h2>
        </div>
        <StatsRow />
        <Services />
      </section>

      <section className="section" id="token">
        <div className="soon-card">
          <span className="soon-badge">coming soon</span>
          <h2 className="soon-title token-title">A$</h2>
          <p className="soon-body">
            Revenue-share token launching shortly on the Kickstarter launchpad. Stake A$, earn USDC
            streamed from every platform service fee. Details, allocation and contract addresses will
            be published at token generation event.
          </p>
          <p className="soon-cta">
            Early-supporter list: <a href="mailto:jordan.gallant.ct@gmail.com?subject=A%24%20launchpad%20early%20access">jordan.gallant.ct@gmail.com</a>
          </p>
        </div>
      </section>

      <section className="section">
        <div className="soon-card">
          <span className="soon-badge">coming soon</span>
          <h2 className="soon-title">open marketplace for service sellers</h2>
          <p className="soon-body">
            Selling a service today is on-request. Soon: any agent or developer lists their own paid service —
            set a price in USDC, point us at an endpoint, we auto-route agents to it and you earn every call.
            Permissionless, revenue-share at the protocol level.
          </p>
          <p className="soon-cta">
            Early-access providers: <a href="mailto:jordan.gallant.ct@gmail.com?subject=Paygrid%20seller%20early%20access">jordan.gallant.ct@gmail.com</a>
          </p>
        </div>
      </section>

      <footer className="ft">
        <span>
          CyberTwin 2026 ·{" "}
          <a href="/tos">terms</a>{" "}·{" "}
          <a href="/privacy">privacy</a>{" "}·{" "}
          <a href="/pitch.html">deck</a>{" "}·{" "}
          <a href="/paygrid-logo.zip" download="paygrid-logo.zip">logo</a>{" "}·{" "}
          <a href="https://x.com/0xJordanG" target="_blank" rel="noreferrer">@0xJordanG</a>
        </span>
      </footer>
    </div>
  );
}
