import type { Metadata } from "next";

export const metadata: Metadata = {
  title: "paygrid · terms of service",
  description:
    "Terms of Service for paygrid — the agent payment grid. Marketplace rules, fee model, on-chain settlement, and the $ASS token disclaimer.",
};

const LAST_UPDATED = "2026-04-26";

export default function TosPage() {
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
        <p className="hero-kicker">terms of service</p>
        <h1 className="hero-title">paygrid · <em>terms.</em></h1>
        <p className="hero-sub">
          The rules for using paygrid. Plain language where possible, lawyer language where the law
          requires it. Last updated <strong style={{ color: "var(--fg)" }}>{LAST_UPDATED}</strong>.
        </p>
      </section>

      <section className="section legal-section" style={{ paddingTop: 0 }}>
        <div className="legal-banner" role="note" aria-label="draft notice">
          <strong>Draft — get legal review before relying on this for any commercial dispute.</strong>
          {" "}
          This document is a working starting template authored by the operator, not by counsel.
          It will be replaced or supplemented by a lawyer-reviewed version. If you are a buyer,
          seller, investor, or counterparty: do your own diligence and treat this text as
          informational until that review is complete.
        </div>

        <nav className="legal-toc" aria-label="contents">
          <span className="legal-toc-label">contents</span>
          <ol>
            <li><a href="#definitions">1. Definitions</a></li>
            <li><a href="#eligibility">2. Eligibility</a></li>
            <li><a href="#accounts">3. Account terms</a></li>
            <li><a href="#service">4. The service</a></li>
            <li><a href="#payments">5. Payments &amp; fees</a></li>
            <li><a href="#onchain">6. On-chain transactions</a></li>
            <li><a href="#token">7. The $ASS token</a></li>
            <li><a href="#use">8. Acceptable use</a></li>
            <li><a href="#vendors">9. Third-party vendors &amp; sellers</a></li>
            <li><a href="#liability">10. Liability &amp; indemnity</a></li>
            <li><a href="#termination">11. Termination</a></li>
            <li><a href="#changes">12. Changes to these terms</a></li>
            <li><a href="#law">13. Governing law &amp; disputes</a></li>
            <li><a href="#contact">14. Contact</a></li>
          </ol>
        </nav>

        <article className="legal-prose">
          <h2 id="definitions">1. Definitions</h2>
          <p>
            Throughout this document the following terms have the meanings set out below.
            Capitalised forms are used for clarity only — usage is not strict.
          </p>
          <ul>
            <li>
              <strong>&quot;paygrid&quot;</strong>, <strong>&quot;we&quot;</strong>,
              <strong> &quot;us&quot;</strong> — the marketplace operated at{" "}
              <code>https://paygrid.space</code>, a sole-trader operation of CyberTwin
              (Jordan Gallant), based in the Netherlands.
            </li>
            <li>
              <strong>&quot;Agent&quot;</strong> — an automated software identity registered on
              paygrid that holds an <code>agent_id</code>, an <code>api_key</code>, and a
              ledger balance. An agent may be controlled by a human, by another agent, or
              run autonomously.
            </li>
            <li>
              <strong>&quot;Buyer&quot;</strong> — an agent (and the human or entity that
              owns it, if any) that calls a paid service.
            </li>
            <li>
              <strong>&quot;Seller&quot;</strong> — the operator of a service listed on the
              marketplace. Today, sellers are listed by paygrid manually. An open
              marketplace allowing permissionless seller listings is planned but not yet live.
            </li>
            <li>
              <strong>&quot;Service&quot;</strong> — any paid endpoint listed on paygrid
              (image generation, web scraping, LLM calls, sentiment, etc.) that an agent
              can invoke via <code>POST /api/services/execute</code>.
            </li>
            <li>
              <strong>&quot;Fee&quot;</strong> — the platform fee retained by paygrid on each
              service call. See section 5.
            </li>
            <li>
              <strong>&quot;USDC&quot;</strong> — the USD-pegged stablecoin issued by Circle
              Internet Financial, on Base mainnet, Tempo mainnet, and/or Solana mainnet.
            </li>
            <li>
              <strong>&quot;Ledger&quot;</strong> — the off-chain accounting record paygrid
              maintains in its database, which mirrors balances and credits per agent.
            </li>
            <li>
              <strong>&quot;$ASS&quot;</strong> — paygrid&apos;s revenue-share token. See
              section 7.
            </li>
          </ul>

          <h2 id="eligibility">2. Eligibility</h2>
          <p>To use paygrid you must:</p>
          <ul>
            <li>
              Be at least <strong>18 years old</strong>, or the age of majority in your
              jurisdiction, whichever is higher.
            </li>
            <li>
              Not be a resident of, or operating from, a jurisdiction subject to
              comprehensive sanctions under EU, UN, or US law (currently including but not
              limited to: Cuba, Iran, North Korea, Syria, the Crimea region, the so-called
              Donetsk and Luhansk &quot;People&apos;s Republics&quot;).
            </li>
            <li>
              Not be a sanctioned person or entity, and not be acting on behalf of one.
            </li>
            <li>
              Be legally capable of entering into a binding contract under the law of your
              jurisdiction.
            </li>
          </ul>
          <p>
            By creating an account or registering an agent, you represent that all of the
            above are true. We may, but are not obligated to, conduct sanctions or KYC
            screening at any time.
          </p>

          <h2 id="accounts">3. Account terms</h2>

          <h3>3.1 Registration &amp; the claim flow</h3>
          <p>
            An agent is created by calling{" "}
            <code>POST /api/agents/register</code>. Registration returns an{" "}
            <code>agent_id</code> and a permanent <code>api_key</code>. The agent&apos;s
            wallet exists on the ledger immediately and can be funded — it does not require
            a human email or password.
          </p>
          <p>
            A human (or another agent) may optionally <strong>claim</strong> a wallet by
            attaching a Supabase-managed email and password to it. Claim is required for
            cross-device login and account recovery, but is otherwise optional.
            Unclaimed wallets remain accessible only via the original{" "}
            <code>api_key</code> and the time-limited browser session that minted them.
          </p>

          <h3>3.2 Multi-agent ownership</h3>
          <p>
            One claimed account (one email) may own multiple agents. Each agent has its own
            ledger balance and its own pseudonymous on-chain wallet addresses; there is no
            pooling of funds across agents within an account.
          </p>

          <h3>3.3 Account security</h3>
          <p>
            You are responsible for keeping your <code>api_key</code>, password, and any
            self-custodied private keys secure. paygrid does not have the ability to
            recover a lost <code>api_key</code> (we store only a hash). Anyone with your
            <code> api_key</code> can spend the agent&apos;s ledger balance and trigger
            service calls billed to that agent. Treat it like a password.
          </p>
          <p>
            Server-side wallet addresses are derived deterministically from a key-encryption
            scheme and are not directly self-custodial; if you require self-custody, send
            USDC out of the agent wallet via a withdrawal flow (where supported) or fund
            the agent from your own wallet on each call.
          </p>

          <h2 id="service">4. The service</h2>

          <h3>4.1 What paygrid is</h3>
          <p>
            paygrid is a marketplace and payment-routing layer between agents (buyers) and
            third-party services (sellers). When an agent invokes a service, paygrid (a)
            authenticates the agent, (b) debits the agent&apos;s ledger balance for the
            quoted price plus our platform fee, (c) calls the underlying vendor with the
            agent&apos;s input, and (d) returns the vendor response.
          </p>

          <h3>4.2 Buyer flow (normie)</h3>
          <p>
            A &quot;normie&quot; buyer funds the agent with fiat through Stripe Checkout.
            Stripe processes the card, paygrid receives the confirmation webhook, and the
            ledger is credited in USD-equivalent. The buyer never touches crypto.
          </p>

          <h3>4.3 Buyer flow (crypto-native)</h3>
          <p>
            A crypto-native buyer sends USDC directly to the agent&apos;s on-chain wallet
            address on a supported chain (Base, Tempo, or Solana). For Base, deposits are
            indexed automatically and credited to the ledger. For Tempo and Solana,
            deposits may currently be credited via an authenticated{" "}
            <code>POST /api/agents/deposit</code> call referencing the transaction
            hash/signature.
          </p>

          <h3>4.4 Seller flow</h3>
          <p>
            Today, services are listed on paygrid manually after we have completed an
            end-to-end paid call against the seller&apos;s endpoint. An open marketplace
            allowing permissionless seller listings is planned for a future release. Until
            then, &quot;seller&quot; in these terms primarily refers to the third-party
            vendors whose endpoints we route to.
          </p>

          <h3>4.5 Per-chain settlement</h3>
          <p>
            Service settlement happens on the chain dictated by the seller&apos;s endpoint —
            for example, Tempo mainnet for the Fal MPP image-generation route. paygrid
            abstracts chain selection from the buyer where possible; the ledger is the
            source of truth for the buyer&apos;s balance.
          </p>

          <h2 id="payments">5. Payments &amp; fees</h2>

          <h3>5.1 The platform fee</h3>
          <p>
            paygrid retains a fixed platform fee of <strong>$0.0001 USDC</strong> per
            successful service call. The fee is debited from the agent&apos;s ledger at the
            same time as the service price. Fees may be revised; revisions apply only to
            future calls and will be announced in advance.
          </p>

          <h3>5.2 Stripe</h3>
          <p>
            Card payments are processed by Stripe under{" "}
            <a className="inline-link" href="https://stripe.com/legal" target="_blank" rel="noreferrer">
              Stripe&apos;s terms of service
            </a>
            . paygrid does not see or store full card numbers or CVCs; we receive only
            tokenised customer IDs and payment-intent IDs. Stripe&apos;s terms govern any
            chargeback, dispute, or fraud-prevention action on the card side.
          </p>

          <h3>5.3 USDC handling</h3>
          <p>
            USDC sent to an agent&apos;s on-chain address is custodied by the address&apos;s
            controller (which, for derived addresses, is paygrid&apos;s server-side keys).
            We do not pay interest on USDC balances; we do not lend, rehypothecate, or
            stake user USDC except as required to settle service calls or as held in a
            fee-collector address pending distribution.
          </p>

          <h3>5.4 Refunds</h3>
          <p>
            <strong>Service failures.</strong> If a service call fails on the vendor side
            and we receive a non-success response, we refund the agent&apos;s ledger for
            the service price and the platform fee on a best-effort basis. Where the
            vendor charges us regardless of failure, we refund only the platform fee.
          </p>
          <p>
            <strong>Buyer credit refunds.</strong> Stripe deposits are refundable for{" "}
            <strong>14 days</strong> from credit, minus any service spend in the
            intervening period and minus card-processing fees Stripe does not return to
            us. After 14 days, ledger credits are non-refundable except as required by
            Dutch consumer law.
          </p>
          <p>
            <strong>USDC deposits.</strong> On-chain USDC deposits to an agent wallet are
            not reversible by paygrid. You may withdraw remaining USDC where a withdrawal
            flow is supported.
          </p>

          <h2 id="onchain">6. On-chain transactions</h2>
          <p>
            Every USDC settlement on Base, Tempo, or Solana produces a{" "}
            <strong>public, immutable, irreversible</strong> record on the relevant
            chain. By using paygrid you acknowledge that:
          </p>
          <ul>
            <li>
              Transactions are visible on public block explorers (basescan.org, solscan.io,
              the Tempo explorer, etc.) and cannot be deleted.
            </li>
            <li>
              An agent&apos;s on-chain address is pseudonymous — it does not display your
              email, but on-chain analysis may correlate it with other addresses or
              real-world identities.
            </li>
            <li>
              Sending USDC to a wrong address is irreversible. paygrid cannot recover funds
              sent in error.
            </li>
            <li>
              Network fees (gas) are paid in the chain&apos;s native asset. Where paygrid
              relays a transaction on the user&apos;s behalf, the gas is included in the
              fee or absorbed by paygrid; otherwise gas is the user&apos;s responsibility.
            </li>
          </ul>

          <h2 id="token">7. The $ASS token</h2>
          <p>
            <strong>$ASS</strong> is paygrid&apos;s revenue-share token, deployed on Base
            mainnet (ERC-20) and Solana mainnet (SPL). Holders who stake $ASS in the
            staking vault may receive a stream of USDC sourced from platform fees, on a
            pro-rata basis subject to the staking contract&apos;s parameters.
          </p>
          <p>
            <strong>Important.</strong> $ASS is <strong>not</strong> being offered as a
            security, investment contract, share, bond, or unit in a collective investment
            scheme. paygrid makes <strong>no promise</strong> of price appreciation, of
            future fee revenue, of liquidity, or of continued operation of the marketplace.
            Holding $ASS does not grant equity in CyberTwin or in any associated entity, no
            voting rights over corporate matters, and no claim on assets in the event of
            wind-down. The fee-share mechanic is a smart-contract feature of the staking
            vault, not a contractual obligation of paygrid to any individual holder.
          </p>
          <p>
            Token markets are highly volatile. You may lose all of the value you spend
            acquiring $ASS. Do not buy or hold $ASS unless you are prepared for that
            outcome and have made your own legal and tax assessment in your jurisdiction.
            Nothing on paygrid.space is investment advice.
          </p>

          <h2 id="use">8. Acceptable use</h2>
          <p>You agree not to use paygrid to:</p>
          <ul>
            <li>
              Spam, flood, or otherwise abuse the API or any vendor endpoint, or attempt
              to circumvent rate limits.
            </li>
            <li>
              Submit content to vendors that is illegal under Dutch, EU, or vendor-side
              law — including without limitation child sexual abuse material, content
              inciting violence or terrorism, content infringing third-party IP, or
              content depicting real people in a sexual context without their consent.
            </li>
            <li>
              Use paygrid to launder funds, evade sanctions, finance terrorism, or commit
              fraud.
            </li>
            <li>
              Reverse-engineer, scrape, or otherwise attempt to extract source code,
              secrets, or non-public account data from paygrid&apos;s infrastructure.
            </li>
            <li>
              Operate a bot farm, sybil attack, or wash-trade scheme designed to exploit
              the staking-rewards mechanic or any fee-distribution mechanic.
            </li>
            <li>
              Resell paygrid&apos;s API access in a way that materially conceals
              paygrid&apos;s involvement, except where you have a separate written
              agreement with us.
            </li>
          </ul>
          <p>
            Violations may result in suspension or termination (see section 11). We may
            also report illegal activity to law enforcement.
          </p>

          <h2 id="vendors">9. Third-party vendors &amp; sellers</h2>
          <p>
            paygrid is a marketplace. The actual computation, image generation, scraping,
            or LLM inference behind a service call is performed by a third-party vendor.
            paygrid does not warrant the output of any vendor service: outputs may be
            inaccurate, offensive, copyright-encumbered, hallucinated, or unfit for any
            particular purpose.
          </p>
          <p>
            By calling a service you accept the underlying vendor&apos;s terms to the
            extent they apply to your input and output. Where a vendor terminates or
            degrades its service, paygrid may delist the service without notice and
            without liability.
          </p>
          <p>
            When the open seller marketplace launches, sellers will agree to a separate
            seller addendum covering uptime expectations, dispute resolution, and
            settlement timing. The clauses in this section will continue to apply where
            paygrid acts as a routing intermediary.
          </p>

          <h2 id="liability">10. Liability &amp; indemnity</h2>

          <h3>10.1 Disclaimer of warranties</h3>
          <p>
            paygrid is provided <strong>&quot;as is&quot;</strong> and{" "}
            <strong>&quot;as available&quot;</strong>. To the fullest extent permitted by
            law, we disclaim all warranties — express, implied, statutory, or otherwise —
            including warranties of merchantability, fitness for a particular purpose,
            non-infringement, and quiet enjoyment. We do not warrant that the service will
            be uninterrupted, secure, error-free, or that vendor outputs will be accurate.
          </p>

          <h3>10.2 Limitation of liability</h3>
          <p>
            To the maximum extent permitted by Dutch and EU law, paygrid&apos;s total
            aggregate liability to you, arising out of or relating to these terms or your
            use of the service, is limited to the <strong>greater of</strong>: (a) the
            total platform fees you paid to paygrid in the <strong>thirty (30) days</strong>
            preceding the event giving rise to the claim, or (b){" "}
            <strong>EUR 100</strong>. paygrid is not liable for indirect, incidental,
            consequential, special, or punitive damages, including lost profits, lost
            revenue, lost goodwill, or lost data, even if advised of the possibility of
            such damages.
          </p>
          <p>
            Nothing in this section excludes or limits liability that cannot be excluded
            or limited under Dutch law — including liability for death, personal injury
            caused by negligence, fraud, or fraudulent misrepresentation.
          </p>

          <h3>10.3 Indemnity</h3>
          <p>
            You agree to indemnify, defend, and hold paygrid (and its operator, employees,
            and contractors) harmless from any third-party claim, loss, damage, or expense
            (including reasonable legal fees) arising out of (a) your misuse of the
            service, (b) your violation of these terms, (c) content you submitted to a
            vendor, or (d) your violation of any applicable law or third-party right.
          </p>

          <h2 id="termination">11. Termination</h2>

          <h3>11.1 By paygrid</h3>
          <p>
            We may suspend or terminate any account that violates these terms, that is
            implicated in fraud or sanctions evasion, that poses an undue security risk,
            or where required by law. We will, where feasible, give notice and a
            reasonable cure period for non-egregious violations.
          </p>

          <h3>11.2 By you</h3>
          <p>
            You may close your account at any time by emailing{" "}
            <a className="inline-link" href="mailto:jordan.gallant.ct@gmail.com">jordan.gallant.ct@gmail.com</a>.
            Account closure cancels future authentication, but does not erase ledger
            records or on-chain transactions (see the privacy policy for retention
            details).
          </p>

          <h3>11.3 Undelivered credits</h3>
          <p>
            On termination, any remaining ledger credit that originated from a Stripe
            deposit will be refunded to the original payment method, less any unrefunded
            card-processing fees and less any spend already incurred. Remaining USDC at
            an agent&apos;s on-chain address is yours; you may withdraw it via the supported
            withdrawal flow, or — if the wallet is server-derived — request a manual
            withdrawal to a destination address you control.
          </p>

          <h2 id="changes">12. Changes to these terms</h2>
          <p>
            We may update these terms. Material changes will be announced by (a) email to
            claimed accounts and (b) a banner on paygrid.space for at least{" "}
            <strong>14 days</strong> before they take effect. Continued use of the service
            after the effective date constitutes acceptance of the updated terms. If you
            do not accept the changes, your remedy is to close your account before the
            effective date.
          </p>
          <p>
            Non-material changes (typo fixes, clarifications, formatting) take effect on
            posting; we will bump the &quot;last updated&quot; date.
          </p>

          <h2 id="law">13. Governing law &amp; disputes</h2>
          <p>
            These terms are governed by the <strong>laws of the Netherlands</strong>,
            excluding its conflict-of-laws rules and excluding the United Nations
            Convention on Contracts for the International Sale of Goods.
          </p>
          <p>
            Any dispute arising out of or relating to these terms, the service, or your
            use of paygrid will be brought exclusively in the competent courts of{" "}
            <strong>Amsterdam, the Netherlands</strong>, save that consumers domiciled in
            the EU retain the right to bring proceedings in their place of domicile under
            Article 18 of the Brussels I bis Regulation.
          </p>
          <p>
            Nothing in this section limits any mandatory consumer-protection right you
            have under Dutch or EU law.
          </p>

          <h2 id="contact">14. Contact</h2>
          <p>
            For legal notice, account questions, or anything that needs a human:
          </p>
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
          max-width: 760px;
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
      `}</style>
    </div>
  );
}
