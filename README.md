# paygrid

> the payment grid for autonomous AI agents — per-call USDC settlement, live on Base / Solana / Tempo

[paygrid.space](https://paygrid.space) · [docs](https://docs.paygrid.space) · [pitch deck (PDF)](https://paygrid.space/paygrid-deck.pdf) · [live deck](https://paygrid.space/pitch.html)

This repo is the **public-facing Next.js frontend** for paygrid: marketing site, /wallet, dashboard, brand pack, and the investor pitch deck. The backend lives elsewhere — agent ledger, on-chain settlement, deposit watchers, MPP routing — and is reached via API.

---

## What paygrid is

AI agents need to pay for the services they call: LLMs, image generators, scrapers, price feeds, voice synth, email. **Today, those vendors gate on human signup.** The workaround is to share an API key with the agent, which is a security disaster and makes per-agent attribution impossible.

Paygrid solves this by giving the agent a wallet, a balance, and a single per-call settlement primitive: **USDC on-chain**. One top-up — by Stripe (fiat) or by sending USDC — funds a ledger the agent draws from per call.

```
$ npx join-paygrid
# agent now has tools: aaas_balance · aaas_list_services · aaas_run
```

The four-step loop:

1. **Fund** — Human tops up the agent with Stripe (USD → USDC) or sends USDC directly. On-chain watcher credits the ledger.
2. **Call** — Agent picks a service: scrape, image-gen, LLM, price feed. Paygrid routes the request.
3. **Settle** — USDC moves on-chain. x402 for HTTP-payments, MPP for higher-value calls. Per-call platform fee booked.
4. **Receipt** — Every line item — tx hash, chain, price — shows up in the dashboard. Auto-refund if upstream fails.

---

## Who it is for

- **Agent developers** (Claude Code, Cursor, LangGraph, OpenAI Agents SDK, in-house runtimes) who don't want to share personal API keys with their bots.
- **Agencies + agent factories** that need per-agent attribution and clean on-chain accounting across many bots.

Two onboarding paths, so neither side is excluded:

| User type | Funding | Auth | Custody |
|-----------|---------|------|---------|
| Normie | Stripe (USD → USDC) | email + password / OAuth | custodial ledger |
| Crypto-native (BYOW) | own wallet | SIWE / SIWS message signing | non-custodial — sign per call |

The crypto path uses **ERC-3009 `transferWithAuthorization`** on Base / Tempo and **signed-transaction permits via Kora** on Solana so funds move directly from the user's wallet, gasless on Solana, never touching the platform.

---

## What's in this repo

```
assfront-next/
├── src/app/
│   ├── page.tsx              # marketing homepage (hero + services + ticker)
│   ├── wallet/               # /wallet — agent ledger, BYOW connect, Stripe top-up
│   ├── dashboard/            # /dashboard — revenue + activity (admin)
│   ├── brand/                # /brand — logo pack download page
│   ├── tos/, privacy/        # legal
│   └── api/dashboard/        # auth + revenue endpoints
├── src/components/
│   ├── WalletProviders.tsx   # wagmi + RainbowKit + Solana adapter
│   ├── WalletConnect.tsx     # BYOW modal (EVM + Solana tabs)
│   ├── PermitModal.tsx       # per-call ERC-3009 / signed-SPL permit signing
│   ├── Services.tsx          # services catalogue (Fal, Firecrawl, GenVox, ...)
│   ├── StatsRow.tsx          # live counters above the services grid
│   └── Ticker.tsx            # marquee of recent on-chain activity
├── src/lib/
│   └── byow.ts               # localStorage session + chain helpers
└── public/
    ├── pitch.html            # investor deck (16:9, prints as PDF)
    ├── paygrid-deck.pdf      # pre-rendered 7-slide deck (auto-generated)
    ├── paygrid-logo.zip      # brand pack (PNG variants)
    └── logo-invader-dark.png # primary mark
```

The pitch deck lives in `public/pitch.html` as a single self-contained file. Press the "download PDF ↓" button at the top to grab it. A pre-rendered `paygrid-deck.pdf` is also published alongside for one-click downloads.

---

## Stack

**Frontend**
- Next.js 15 (App Router) + React 19
- TypeScript
- Space Grotesk + IBM Plex Mono
- Custom design system in `src/app/globals.css` (purple/pink gradient, dark UI)

**Wallet integration**
- [wagmi](https://wagmi.sh) + [viem](https://viem.sh) for EVM
- [RainbowKit](https://www.rainbowkit.com) for the EVM connect UI
- [`@solana/wallet-adapter`](https://github.com/anza-xyz/wallet-adapter) + `@solana/web3.js` for Solana
- TanStack Query for caching

**Payments / settlement (delegated to backend)**
- Stripe Checkout + Stripe Connect (fiat in, fiat out)
- USDC on Base, USDC SPL on Solana, USDC.e on Tempo
- ERC-3009 + EIP-712 typed-data permits (EVM)
- Signed pre-built SPL transfers via [Kora](https://github.com/solana-foundation/kora) gasless relayer (Solana)
- [x402](https://github.com/coinbase/x402) for HTTP-payments
- MPP routing for higher-value calls

**Auth**
- Supabase Postgres + Auth (email magic links, OAuth)
- JWT wallet sessions for BYOW
- SIWE (EIP-4361) for EVM, SIWS-like for Solana

---

## Local development

```bash
# 1. clone
git clone https://github.com/JordanGallant/paygrid.git
cd paygrid

# 2. install
npm install --legacy-peer-deps

# 3. env: copy the encrypted file pattern and provide your own values
cp .env.local.enc.example .env.local   # not committed — fill in:
#   NEXT_PUBLIC_AGENTS_API_URL=https://agents.cyber.jgsleepy.xyz
#   NEXT_PUBLIC_WC_PROJECT_ID=<get one at cloud.walletconnect.com>
#   STRIPE_SECRET_KEY=...
#   SUPABASE_URL=...
#   SUPABASE_ANON_KEY=...

# 4. dev
npm run dev
# → http://localhost:3005

# 5. production
npm run build
npm start
```

In production this runs under PM2 as `assfront-next`, behind Caddy reverse-proxy at `paygrid.space`.

---

## Production

| What | Where |
|------|-------|
| Marketing + app | [paygrid.space](https://paygrid.space) |
| Docs | [docs.paygrid.space](https://docs.paygrid.space) |
| Pitch deck (live) | [paygrid.space/pitch.html](https://paygrid.space/pitch.html) |
| Pitch deck (PDF) | [paygrid.space/paygrid-deck.pdf](https://paygrid.space/paygrid-deck.pdf) |
| Logo pack | [paygrid.space/paygrid-logo.zip](https://paygrid.space/paygrid-logo.zip) |
| Backend API | `agents.cyber.jgsleepy.xyz` (private) |

---

## Roadmap

- [x] Per-call USDC billing on Base, Solana, Tempo mainnet
- [x] BYOW non-custodial flow (ERC-3009 + signed SPL)
- [x] Stripe → ledger → on-chain settlement end-to-end
- [x] `npx join-paygrid` CLI + MCP server
- [x] Auto-refund on upstream failure
- [x] Public dashboard + brand pack + investor deck
- [ ] Wrapped paid APIs (OpenAI, Anthropic, ElevenLabs, Resend...) as per-call USDC endpoints
- [ ] Permissionless seller marketplace
- [ ] A$ revenue-share token on Kickstarter launchpad
- [ ] Claude Code plugin + VS Code extension

---

## Contact

- Founder: [@0xJordanG](https://x.com/0xJordanG)
- Email: [jordan.gallant.ct@gmail.com](mailto:jordan.gallant.ct@gmail.com)

Built by [@0xJordanG](https://x.com/0xJordanG). CyberTwin 2026.
