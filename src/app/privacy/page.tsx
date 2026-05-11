import type { Metadata } from "next";

export const metadata: Metadata = {
  title: "paygrid · privacy policy",
  description:
    "Privacy Policy for paygrid — what we collect, where it flows, and your GDPR rights as an EU data subject.",
};

const LAST_UPDATED = "2026-04-26";

type DataRow = {
  what: string;
  where: string;
  why: string;
};

const DATA_ROWS: DataRow[] = [
  {
    what: "Email address (only if you claim a wallet)",
    where: "Supabase Auth (Postgres + auth schema)",
    why: "Cross-device login, account recovery, transactional email",
  },
  {
    what: "Password hash",
    where: "Supabase Auth (bcrypt-equivalent, never plaintext)",
    why: "Authentication for claimed accounts",
  },
  {
    what: "Wallet addresses (EVM + Solana, derived per agent)",
    where: "Supabase + on-chain (public)",
    why: "Routing payments to and from the agent",
  },
  {
    what: "Service-call inputs (e.g. prompts, scrape URLs)",
    where: "Forwarded to vendor; metadata only retained ≤30 days",
    why: "Executing the requested service, debugging, abuse review",
  },
  {
    what: "Stripe customer ID + payment-intent IDs",
    where: "Supabase ledger + Stripe",
    why: "Reconciling card deposits with ledger credits, refunds",
  },
  {
    what: "IP addresses + User-Agent",
    where: "HTTP logs, rate-limit counters (short-lived)",
    why: "Rate limiting, fraud and abuse prevention, debugging",
  },
  {
    what: "Cookies / localStorage",
    where: "Your browser",
    why: "Session management — never advertising or behavioural profiling",
  },
];

type ThirdParty = {
  name: string;
  receives: string;
  region: string;
};

const THIRD_PARTIES: ThirdParty[] = [
  { name: "Stripe",        receives: "Card data, billing email, payment metadata. paygrid does not see card numbers.", region: "US / EU" },
  { name: "Supabase",      receives: "Email, password hash, agent metadata, ledger entries.",                          region: "EU (Frankfurt)" },
  { name: "Helius",        receives: "Solana RPC queries (addresses, signatures). No PII.",                            region: "US" },
  { name: "HyperSync / Envio", receives: "Base RPC indexing queries (addresses, blocks). No PII.",                     region: "EU" },
  { name: "Fal.ai",        receives: "Image-generation prompts and parameters when you call a Fal route.",             region: "US" },
  { name: "Firecrawl",     receives: "URLs you ask paygrid to scrape, plus scrape options.",                           region: "US" },
  { name: "GenVox",        receives: "Subreddit / topic queries when you call the Reddit-sentiment route.",            region: "US" },
  { name: "Anthropic / OpenAI", receives: "Prompts you send to LLM routes (planned / future routes).",                 region: "US" },
  { name: "Cloudflare / Vercel", receives: "DNS, edge routing, TLS termination, HTTP logs.",                           region: "Global" },
  { name: "Hetzner",       receives: "Server hosting — encrypted disks, no application-layer access to data.",         region: "EU (Germany / Finland)" },
];

type CookieRow = {
  key: string;
  kind: "cookie" | "localStorage";
  purpose: string;
  expiry: string;
};

const COOKIES: CookieRow[] = [
  { key: "aaas-wallet-session", kind: "localStorage", purpose: "Wallet-session JWT for the current browser",           expiry: "30 days (server-revocable)" },
  { key: "aaas-supabase",       kind: "localStorage", purpose: "Supabase access + refresh tokens (claimed accounts)",  expiry: "Refresh-token lifetime, sliding" },
  { key: "aaas-selected-agent", kind: "localStorage", purpose: "Last selected agent_id for multi-agent owners",        expiry: "Persists until cleared" },
  { key: "sb-* (Supabase)",     kind: "cookie",       purpose: "Supabase auth helpers, when used",                     expiry: "Per Supabase config" },
  { key: "dashboard admin",     kind: "cookie",       purpose: "Internal admin authentication for /dashboard",         expiry: "Session" },
];

export default function PrivacyPage() {
  return (
    <div className="page legal-page">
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
        <p className="hero-kicker">privacy policy</p>
        <h1 className="hero-title">paygrid · <em>privacy.</em></h1>
        <p className="hero-sub">
          What data we collect, where it goes, how long we keep it, and the GDPR rights you have as an EU
          data subject. Last updated <strong style={{ color: "var(--fg)" }}>{LAST_UPDATED}</strong>.
        </p>
      </section>

      <section className="section legal-section" style={{ paddingTop: 0 }}>
        <div className="legal-banner" role="note" aria-label="draft notice">
          <strong>Draft — get legal review before relying on this for any commercial dispute.</strong>
          {" "}
          This policy is a working starting template authored by the operator, not by counsel. It is meant to
          give you an honest description of how paygrid handles data today, but it has not been reviewed by a
          GDPR specialist. If you are a regulator, an enterprise buyer, or anyone needing legal certainty: please
          treat this text as informational until that review is complete.
        </div>

        <nav className="legal-toc" aria-label="contents">
          <span className="legal-toc-label">contents</span>
          <ol>
            <li><a href="#who">1. Who we are</a></li>
            <li><a href="#what">2. What data we collect</a></li>
            <li><a href="#why">3. Why we collect it</a></li>
            <li><a href="#third-parties">4. Third parties &amp; data flows</a></li>
            <li><a href="#onchain">5. On-chain data is public</a></li>
            <li><a href="#cookies">6. Cookies &amp; localStorage</a></li>
            <li><a href="#retention">7. Data retention</a></li>
            <li><a href="#gdpr">8. GDPR rights</a></li>
            <li><a href="#children">9. Children</a></li>
            <li><a href="#security">10. Security</a></li>
            <li><a href="#international">11. International transfers</a></li>
            <li><a href="#updates">12. Updates to this policy</a></li>
            <li><a href="#contact">13. Contact</a></li>
          </ol>
        </nav>

        <article className="legal-prose">
          <h2 id="who">1. Who we are</h2>
          <p>
            paygrid is operated as a sole proprietorship by <strong>Jordan Gallant</strong> trading as{" "}
            <strong>CyberTwin</strong>, based in the <strong>Netherlands</strong>. For the purposes of the
            EU General Data Protection Regulation (GDPR) we are the <em>data controller</em> for the
            personal data described in this policy.
          </p>
          <p>
            Privacy contact:{" "}
            <a className="inline-link" href="mailto:jordan.gallant.ct@gmail.com">jordan.gallant.ct@gmail.com</a>.
          </p>
          <p style={{ color: "var(--fg-faint)", fontSize: 13 }}>
            We have not appointed a Data Protection Officer; we are not currently required to under Article 37
            GDPR. If our scale changes that, we will appoint one and update this section.
          </p>

          <h2 id="what">2. What data we collect</h2>
          <p>
            We collect only what we need to run the service. The full list is below.
          </p>
          <div className="legal-table-wrap">
            <table className="legal-table" aria-label="data collected">
              <thead>
                <tr>
                  <th>What</th>
                  <th>Where</th>
                  <th>Why</th>
                </tr>
              </thead>
              <tbody>
                {DATA_ROWS.map((r) => (
                  <tr key={r.what}>
                    <td>{r.what}</td>
                    <td>{r.where}</td>
                    <td>{r.why}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
          <p>
            We do <strong>not</strong> sell your data. We do <strong>not</strong> run advertising or
            behavioural-tracking pixels. We do <strong>not</strong> build profiles of you for marketing purposes.
          </p>

          <h2 id="why">3. Why we collect it</h2>
          <p>Each piece of data is collected for one or more of the following purposes (Article 6 GDPR bases):</p>
          <ul>
            <li>
              <strong>Performance of a contract (Art. 6(1)(b)):</strong> running the marketplace, executing service
              calls you initiate, processing deposits and refunds.
            </li>
            <li>
              <strong>Legal obligation (Art. 6(1)(c)):</strong> retaining financial / ledger records as required
              by Dutch tax and bookkeeping law.
            </li>
            <li>
              <strong>Legitimate interest (Art. 6(1)(f)):</strong> fraud and abuse prevention (IP-based rate
              limiting, sanity checks on Stripe deposits), basic operational logging.
            </li>
            <li>
              <strong>Consent (Art. 6(1)(a)):</strong> any optional marketing emails (we send none today; if we
              add them they will be opt-in).
            </li>
          </ul>

          <h2 id="third-parties">4. Third parties &amp; data flows</h2>
          <p>
            paygrid is a marketplace. To deliver a service, your input frequently has to flow to a third-party
            vendor. We list every recipient, what they receive, and roughly where they sit:
          </p>
          <div className="legal-table-wrap">
            <table className="legal-table" aria-label="third parties">
              <thead>
                <tr>
                  <th>Provider</th>
                  <th>What it receives</th>
                  <th>Region</th>
                </tr>
              </thead>
              <tbody>
                {THIRD_PARTIES.map((t) => (
                  <tr key={t.name}>
                    <td><strong>{t.name}</strong></td>
                    <td>{t.receives}</td>
                    <td>{t.region}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
          <p>
            We do not authorise these processors to use your data for their own marketing. Each processor has
            its own privacy policy that governs what it does with the data it receives.
          </p>

          <h2 id="onchain">5. On-chain data is public</h2>
          <p>
            <strong>Important.</strong> When you (or your agent) send USDC to an agent&apos;s on-chain wallet on
            Base, Tempo, or Solana, that transaction is permanently recorded on a public blockchain. We cannot
            delete it, redact it, or hide it. Anyone can view it on a block explorer such as basescan.org,
            solscan.io, or the relevant Tempo explorer.
          </p>
          <p>
            Wallet addresses are pseudonymous — they do not display your email — but on-chain analytics tools
            can correlate addresses with each other and (sometimes) with real-world identities. If this matters
            to your threat model, do not send USDC to a paygrid agent wallet from an address you wish to keep
            private.
          </p>
          <p>
            This means the GDPR &quot;right to erasure&quot; (section 8) cannot extend to on-chain transaction
            records. We address erasure by severing the link between you and the address in our own systems, but
            the chain record itself persists.
          </p>

          <h2 id="cookies">6. Cookies &amp; localStorage</h2>
          <p>
            paygrid uses only the cookies and localStorage keys necessary to operate the service. We do not use
            advertising cookies, third-party tracking pixels, analytics cookies, or any cookie that profiles
            you across sites.
          </p>
          <div className="legal-table-wrap">
            <table className="legal-table" aria-label="cookies">
              <thead>
                <tr>
                  <th>Key</th>
                  <th>Type</th>
                  <th>Purpose</th>
                  <th>Expiry</th>
                </tr>
              </thead>
              <tbody>
                {COOKIES.map((c) => (
                  <tr key={c.key}>
                    <td><code>{c.key}</code></td>
                    <td>{c.kind}</td>
                    <td>{c.purpose}</td>
                    <td>{c.expiry}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
          <p>
            Because all of these are strictly necessary for the service to function, the EU ePrivacy Directive
            does not require a consent banner for them. If we ever add an analytics or marketing cookie, we will
            ask first.
          </p>

          <h2 id="retention">7. Data retention</h2>
          <ul>
            <li>
              <strong>Ledger entries</strong> (deposits, debits, fees, refunds) — retained{" "}
              <strong>indefinitely</strong>, as financial records required by Dutch bookkeeping law (a 7-year
              minimum applies to invoice-relevant data; we retain longer for accounting consistency).
            </li>
            <li>
              <strong>Email + password hash</strong> (claimed accounts) — retained until you delete your
              account; then purged within <strong>30 days</strong> from active stores (longer for backup
              snapshots, see security).
            </li>
            <li>
              <strong>Service-call input strings</strong> (prompts, URLs, etc.) — kept as metadata for{" "}
              <strong>up to 30 days</strong> for debugging and abuse review, then redacted from the database.
              The vendor may retain its own copy under its own policy.
            </li>
            <li>
              <strong>HTTP logs</strong> (IP, User-Agent, paths) — retained <strong>up to 30 days</strong> for
              security and rate limiting.
            </li>
            <li>
              <strong>Stripe records</strong> — retained for as long as Stripe&apos;s terms require for
              chargeback and refund handling, typically 18 months from the transaction.
            </li>
            <li>
              <strong>On-chain transactions</strong> — retained <strong>permanently and publicly</strong> by
              the underlying chain. Outside of our control.
            </li>
          </ul>

          <h2 id="gdpr">8. GDPR rights</h2>
          <p>
            If you are in the EU/EEA you have the rights set out in Articles 15–21 GDPR. paygrid honours these
            rights for data we control:
          </p>

          <h3>8.1 Right of access (Art. 15)</h3>
          <p>
            You can ask us for a copy of the personal data we hold about you. We will respond within{" "}
            <strong>30 days</strong> (extendable by 60 days where the request is complex) and provide an export
            in a machine-readable format where feasible.
          </p>

          <h3>8.2 Right to rectification (Art. 16)</h3>
          <p>
            You can ask us to correct inaccurate personal data — for example, an outdated email or a misspelt
            agent name. You can do most rectification yourself from <a className="inline-link" href="/wallet">/wallet</a>.
          </p>

          <h3>8.3 Right to erasure (Art. 17)</h3>
          <p>
            You can ask us to delete your personal data. We will erase data we control, with the following
            carve-outs:
          </p>
          <ul>
            <li>
              <strong>Ledger / financial records</strong> — retained as legally required (Dutch bookkeeping law).
              We will pseudonymise where feasible but cannot delete.
            </li>
            <li>
              <strong>On-chain transactions</strong> — public and immutable; we cannot remove them. We will
              dissociate them from your identity in our own systems.
            </li>
            <li>
              <strong>Active fraud / abuse cases</strong> — data may be retained until resolved, under Art.
              17(3)(e) GDPR.
            </li>
          </ul>

          <h3>8.4 Right to data portability (Art. 20)</h3>
          <p>
            You can ask us for the data you provided to us in a structured, commonly used, machine-readable
            format (we use JSON), and where technically feasible we can transmit it directly to another
            controller.
          </p>

          <h3>8.5 Right to object (Art. 21)</h3>
          <p>
            You can object to processing based on legitimate interest. Where the objection is well-founded, we
            will stop processing for that purpose unless we have compelling legitimate grounds that override
            yours.
          </p>

          <h3>8.6 Right to lodge a complaint</h3>
          <p>
            If you believe we are mishandling your data and we have not resolved the issue to your satisfaction,
            you can lodge a complaint with the{" "}
            <strong>Dutch Data Protection Authority (Autoriteit Persoonsgegevens)</strong>:
          </p>
          <p className="legal-contact">
            Autoriteit Persoonsgegevens<br />
            Postbus 93374, 2509 AJ Den Haag<br />
            <a className="inline-link" href="https://www.autoriteitpersoonsgegevens.nl" target="_blank" rel="noreferrer">
              autoriteitpersoonsgegevens.nl ↗
            </a>
          </p>
          <p>
            If you reside in another EU member state, you may instead lodge a complaint with your national
            supervisory authority.
          </p>

          <h2 id="children">9. Children</h2>
          <p>
            paygrid is not intended for users under <strong>18 years of age</strong>. We do not knowingly
            collect data from minors. If we discover that an account belongs to a minor, we will close it and
            delete the associated personal data (subject to the financial-record carve-out in section 7).
          </p>

          <h2 id="security">10. Security</h2>
          <p>We take a defence-in-depth approach to securing your data:</p>
          <ul>
            <li>
              <strong>Encryption in transit:</strong> TLS 1.2+ on every public endpoint. Internal service-to-service
              traffic is TLS-protected or runs on a private network.
            </li>
            <li>
              <strong>Encryption at rest:</strong> sensitive secrets (API keys, derived wallet keys, vendor
              credentials) are encrypted with{" "}
              <a className="inline-link" href="https://github.com/getsops/sops" target="_blank" rel="noreferrer">sops</a>
              {" "}+ <a className="inline-link" href="https://age-encryption.org" target="_blank" rel="noreferrer">age</a>.
              Database disks are encrypted at the host level.
            </li>
            <li>
              <strong>Multisig (planned):</strong> the platform fee_collector address is currently a
              hot-wallet derived address; migration to a multi-signature setup is on the roadmap and will be
              announced when complete.
            </li>
            <li>
              <strong>Access control:</strong> the operator is the sole admin. There are no third-party staff
              with database access.
            </li>
            <li>
              <strong>Incident response:</strong> if we detect or are notified of a personal-data breach
              meeting the Article 33 GDPR threshold, we will notify the Dutch DPA within 72 hours and notify
              affected users where the breach is likely to result in a high risk to their rights and freedoms
              (Art. 34). Email any suspected security issue to{" "}
              <a className="inline-link" href="mailto:jordan.gallant.ct@gmail.com">jordan.gallant.ct@gmail.com</a>.
            </li>
          </ul>

          <h2 id="international">11. International transfers</h2>
          <p>
            Several of the third-party processors listed in section 4 are based in the United States or operate
            globally. Where personal data is transferred outside the EEA, we rely on one or more of the
            following safeguards as appropriate:
          </p>
          <ul>
            <li>
              <strong>Standard Contractual Clauses (SCCs)</strong> as published by the European Commission,
              under Article 46 GDPR.
            </li>
            <li>
              <strong>EU–US Data Privacy Framework</strong> certification, where the recipient is certified.
            </li>
            <li>
              <strong>Adequacy decisions</strong> for jurisdictions covered by them (e.g. UK adequacy).
            </li>
          </ul>
          <p>
            We have not, at the time of this draft, conducted a formal Transfer Impact Assessment for each
            processor. This is on the roadmap and is one of the items earmarked for the legal review.
          </p>

          <h2 id="updates">12. Updates to this policy</h2>
          <p>
            We will update this policy as the platform evolves. The <em>last updated</em> date at the top of
            the page reflects the most recent change. Material changes (for example, adding a new third-party
            processor, or changing retention periods) will be announced by email to claimed accounts and via a
            banner on paygrid.space at least <strong>14 days</strong> before the effective date.
          </p>

          <h2 id="contact">13. Contact</h2>
          <p>For privacy-related questions, GDPR requests, or to exercise any of the rights in section 8:</p>
          <p className="legal-contact">
            <a className="inline-link" href="mailto:jordan.gallant.ct@gmail.com">
              jordan.gallant.ct@gmail.com
            </a>
            <br />
            <span style={{ color: "var(--fg-muted)", fontSize: 13 }}>
              CyberTwin / Jordan Gallant — Netherlands
            </span>
          </p>
        </article>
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

      <style>{`
        .legal-page .legal-section { padding-top: 8px; padding-bottom: 96px; }
        .legal-page .legal-banner {
          margin: 0 0 32px;
          padding: 18px 22px;
          border-radius: var(--radius-md, 14px);
          background: rgba(255, 196, 0, 0.06);
          border: 1px solid rgba(255, 196, 0, 0.28);
          color: var(--fg);
          font-size: 14px;
          line-height: 1.6;
          max-width: 820px;
        }
        .legal-page .legal-banner strong {
          color: #ffd66b;
          display: block;
          margin-bottom: 6px;
          font-weight: 600;
          letter-spacing: 0.01em;
        }
        .legal-page .legal-toc {
          margin: 0 0 40px;
          padding: 18px 22px;
          border-radius: var(--radius-md, 14px);
          background: rgba(18,16,31,0.55);
          border: 1px solid rgba(139,126,242,0.12);
          max-width: 820px;
        }
        .legal-page .legal-toc-label {
          display: block;
          font-size: 11px;
          color: var(--fg-faint);
          text-transform: uppercase;
          letter-spacing: 0.08em;
          margin-bottom: 10px;
          font-family: var(--font-mono), 'IBM Plex Mono', monospace;
        }
        .legal-page .legal-toc ol {
          margin: 0;
          padding: 0;
          list-style: none;
          display: grid;
          grid-template-columns: repeat(auto-fit, minmax(220px, 1fr));
          gap: 6px 18px;
          font-size: 14px;
        }
        .legal-page .legal-toc a {
          color: var(--fg-muted);
          text-decoration: none;
          border-bottom: 1px dashed rgba(139,126,242,0.18);
          transition: color 150ms;
        }
        .legal-page .legal-toc a:hover { color: var(--purple-soft); }
        .legal-page .legal-prose {
          max-width: 820px;
          font-size: 15px;
          line-height: 1.7;
          color: var(--fg-muted);
        }
        .legal-page .legal-prose h2 {
          color: var(--fg);
          font-size: 24px;
          font-weight: 600;
          letter-spacing: -0.01em;
          margin: 56px 0 14px;
          scroll-margin-top: 96px;
        }
        .legal-page .legal-prose h2:first-child { margin-top: 8px; }
        .legal-page .legal-prose h3 {
          color: var(--fg);
          font-size: 17px;
          font-weight: 600;
          margin: 28px 0 10px;
          scroll-margin-top: 96px;
        }
        .legal-page .legal-prose p { margin: 0 0 14px; }
        .legal-page .legal-prose ul {
          margin: 0 0 18px;
          padding-left: 22px;
        }
        .legal-page .legal-prose li { margin: 0 0 8px; }
        .legal-page .legal-prose strong { color: var(--fg); }
        .legal-page .legal-prose code {
          font-family: var(--font-mono), 'IBM Plex Mono', monospace;
          font-size: 13px;
          padding: 1px 5px;
          border-radius: 4px;
          background: rgba(139,126,242,0.10);
          color: var(--purple-soft);
        }
        .legal-page .legal-prose a.inline-link {
          color: var(--purple-soft);
          border-bottom: 1px solid rgba(139,126,242,0.3);
        }
        .legal-page .legal-contact {
          padding: 14px 18px;
          border-radius: var(--radius-md, 14px);
          background: rgba(124,58,237,0.06);
          border: 1px solid rgba(139,126,242,0.18);
          font-family: var(--font-mono), 'IBM Plex Mono', monospace;
          font-size: 14px;
        }
        .legal-page .legal-table-wrap {
          margin: 0 0 24px;
          overflow-x: auto;
          border-radius: var(--radius-md, 14px);
          border: 1px solid rgba(139,126,242,0.12);
          background: rgba(18,16,31,0.55);
        }
        .legal-page .legal-table {
          width: 100%;
          border-collapse: collapse;
          font-size: 13.5px;
          color: var(--fg-muted);
        }
        .legal-page .legal-table thead th {
          text-align: left;
          padding: 12px 14px;
          font-size: 11px;
          font-weight: 600;
          text-transform: uppercase;
          letter-spacing: 0.08em;
          color: var(--fg-faint);
          background: rgba(139,126,242,0.05);
          border-bottom: 1px solid rgba(139,126,242,0.16);
          font-family: var(--font-mono), 'IBM Plex Mono', monospace;
        }
        .legal-page .legal-table tbody td {
          padding: 11px 14px;
          vertical-align: top;
          border-bottom: 1px solid rgba(139,126,242,0.08);
          line-height: 1.55;
        }
        .legal-page .legal-table tbody tr:last-child td { border-bottom: none; }
        .legal-page .legal-table tbody td strong { color: var(--fg); }
        .legal-page .legal-table tbody td code {
          font-family: var(--font-mono), 'IBM Plex Mono', monospace;
          font-size: 12.5px;
          padding: 1px 5px;
          border-radius: 4px;
          background: rgba(139,126,242,0.10);
          color: var(--purple-soft);
        }
      `}</style>
    </div>
  );
}
