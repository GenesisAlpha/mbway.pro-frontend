# MBWAY.PRO — Frontend & Design Implementation Brief

## Design direction
Create a premium fintech experience: confident, clear, modern and conversion-oriented. Avoid generic crypto visuals, excessive neon, generic AI dashboard layouts and overused purple gradients.

Recommended synthesis:
- Public landing: high-contrast editorial structure, strong typography, premium whitespace, restrained motion and a distinctive living mesh / soft gradient field used as background texture only.
- Merchant dashboard: bright, calm, data-first fintech UI; readable tables, clear balances, restrained glass surfaces, strong status hierarchy.
- Admin console: denser technical workspace; dark or neutral surfaces may be used selectively for provider/routing operations, prioritising legibility.
- Shared design tokens, accessible color semantics, responsive layouts, keyboard access and reduced-motion support.

## Public website
- Header: MBWAY.PRO identity, product, pricing, documentation, login.
- Hero: clear proposition that MBWAY.PRO provides payment routes and a simple integration experience. Do not claim unsupported partnerships or guaranteed settlement speeds.
- Tier cards and promotional pricing:
  - D0 Unlimited: base €500, initial promotion €400 (20% off).
  - D0 Limited: base €200, initial promotion €180 (10% off).
  - D3 Unlimited: €60, unchanged.
- Prices are per reservation unit. Quantity selector: 1 / 3 / 5 or custom quantity; calculate totals server-side and client-side from trusted pricing response.
- Show base price crossed out and promotion clearly; preserve campaign start/end and eligibility information.
- How it works: register → explore demo → reserve → complete onboarding/review → activation.
- FAQ, trust/security section, legal/compliance notes and footer.

## Merchant registration and onboarding
Allow registration and demo dashboard access before reservation payment.
Collect progressively:
- full name
- email and verified contact
- company (optional initially)
- business type and description
- monthly processing volume range
- countries of operation
- WhatsApp or Telegram (one required)
- selected tier and quantity
Do not ask for sensitive documents until required by the approved onboarding process.

## Reservation checkout and payment methods (manual billing release)
- Catalog and license price remain in EUR. The cart supports multiple licenses and repeated tiers.
- New license purchases use only finance-approved fixed payment destinations returned by the backend. Supported rails: PIX BRL, IBAN EUR/GBP, USDT (Ethereum, TRON or Solana), and BTC (Bitcoin). Availability is server-controlled; unverified or expired rails must not be displayed.
- Do not require MisticPay credentials for new license purchases. Legacy provider reconciliation remains isolated from manual payment review.
- The server fixes the destination, network, exact amount, currency, exchange rate and unique order reference at creation. Do not invent payment details or use a fallback wallet.
- The buyer can declare payment with the transfer/transaction reference. This only submits the order for review. Finance must independently verify receipt, exact amount, currency, destination and network before approving; compliance/operational gates remain separate.
- A missing or unverified fixed destination is a release blocker for that rail. Payment data stays in the private server configuration, never hardcoded in the frontend.

## Demo dashboard
Use realistic synthetic records with a persistent DEMO label. Disable live payment actions, production API key creation, payouts and routing changes. Never mix demo records with production data.

## Merchant dashboard
Overview: gross volume, MBWAY.PRO fee, net amount, pending, available (only where legally/operationally meaningful); transactions; merchant-safe references/statuses; API keys after activation; webhooks; settlements; onboarding status; support via WebChat, Telegram or WhatsApp.

Never show Provider Fee, Stripe, XPAY, MisticPay, internal account labels, route decisions or upstream errors.

## Admin console
1. Operations overview and health.
2. Provider Connections with provider dropdown, account name, internal comments, secret key, optional publishable key, Validate & Connect, status, balance/capabilities and webhook setup.
3. Tiers, base pricing and promotion campaigns.
4. Routing policies and overrides.
5. Merchant management and activation queue.
6. Reservations and manual Crypto/IBAN payment review queue, including proof and operator confirmation.
7. Transactions, reconciliation and ledger.
8. Customer inbox: unified WebChat, Telegram and WhatsApp conversations.
9. OpenBot task queue, agent assignment, approvals and audit.
10. Digital Business Services catalogue, quotes and orders.
11. Social content calendar and approval workflow (future controlled rollout).

Provider labels and internal notes may appear only in authorised admin views.

## OpenBot operating team
Dedicated roles: Operations Orchestrator; Onboarding & Customer Success; Payments Operations; Customer Support; Digital Business Consultant; Social Media & Content. Human Operations Lead owns approvals.

Agents may explain, collect, classify, draft, research within approved scope, create tasks and escalate. They may not confirm funds, approve compliance, activate merchants, create production keys, change routing, issue refunds, alter ledger entries or publish content without explicit approval.

## Digital Business Services
Initial service concepts: Campaign Analysis, Lead Research, Creative Prompt Packs, Sales Page/Landing Page and Growth Consultation. Service catalogue is configurable with scope, pricing model, deliverables, fulfilment owner and approval gates.

SMM panel services and temporary numbers are future categories, disabled until supplier, legal, platform-policy, privacy and anti-abuse reviews pass. Temporary numbers must not be used to bypass identity checks or platform safeguards.

## Quality gates
- RLS and backend tenant authorization tested.
- No secrets in client bundles or logs.
- Payment creation and webhooks idempotent.
- Unknown payment outcomes reconciled before fallback.
- Manual proof cannot mark payment paid without human confirmation.
- AI tools are allowlisted, tenant-scoped, permissioned and audited.
- Merchant DTOs contain no provider identifiers or upstream errors.
- Demo/production data isolation.
- End-to-end tests for registration, demo, reservation, review and activation.
