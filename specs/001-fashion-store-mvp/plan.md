# Implementation Plan: Fashion Store MVP

**Branch**: `001-fashion-store-mvp` | **Date**: 2026-12-20 | **Spec**: [spec.md](./spec.md)

**Note**: Phase 0 research and Phase 1 design are complete. Supporting artifacts:
[research.md](./research.md), [data-model.md](./data-model.md),
[contracts/routes.md](./contracts/routes.md),
[contracts/server-actions.md](./contracts/server-actions.md),
[contracts/ui-contracts.md](./contracts/ui-contracts.md), and
[quickstart.md](./quickstart.md). `tasks.md` is created by `/speckit.tasks`.

## Summary

Deliver the Fashion Store MVP as one beginner-friendly, mobile-first fashion storefront covering
all six prioritized user stories: catalogue browsing/filter/search/sort (P1), homepage hero and
featured/collection discovery (P2), product details with size/colour selection and add to cart
(P3), cart management (P4), guest Cash on Delivery checkout with durable order confirmation (P5),
and Help & Policies (P6). The implementation must satisfy FR-001 to FR-065 and SC-001 to SC-012
with zero out-of-scope features.

Technical approach: one full-stack **Next.js 16+ App Router** application using **React 19+ Server
Components** by default and **Server Actions** for the four store mutations. **SQLite** through
**Drizzle ORM** and **better-sqlite3** stores structured catalogue, store settings, guest carts,
orders, order-item snapshots, and rate-limit counters. A shared **Tailwind CSS 4 `@theme`** token
set and a typed component library deliver the consistent visual system. Cart identity is an
opaque `HttpOnly` cookie; all prices, totals, availability, and stock are computed or validated
on the server in integer minor units. Order placement runs in one SQLite transaction with guarded
stock decrements, a unique checkout token for idempotency, and immutable order snapshots. Fonts
and imagery are local, free-licence assets; no paid or third-party runtime services are used.

Request flow: Server Component page → repository read → pure domain derivation → shared
components. Mutation flow: native form or client island → Server Action → Zod schema → pure
domain rule → repository/transaction → revalidate (and redirect on order success). Domain rules
in `src/features/*` import neither React nor the database, so they are unit-testable in
isolation; SQL lives only in `src/db/repositories/*`.

## Technical Context

**Language/Version**: TypeScript 5.x with `strict: true`; Node.js 24 LTS; SQLite 3 (bundled by
`better-sqlite3`); JSX/TSX on React 19+.

**Primary Dependencies**: `next` 16+ (App Router, Server Components, Server Actions),
`react` 19+, `react-dom` 19+, `tailwindcss` 4, `zod` 4, `drizzle-orm`, `better-sqlite3`,
`sharp` (via Next.js image optimization), `tsx`. Development: `typescript`, `@types/node`,
`@types/react`, `@types/react-dom`, `@types/better-sqlite3`, `drizzle-kit`, `vitest`,
`@vitejs/plugin-react`, `jsdom`, `@testing-library/react`, `@testing-library/user-event`,
`@testing-library/jest-dom`, `@playwright/test`, `@axe-core/playwright`, `@lhci/cli`, `eslint`,
`eslint-config-next`, `prettier`, `prettier-plugin-tailwindcss`. All are free/open source; each is
justified in [research.md](./research.md) R-01, R-02, R-13, R-15.

**Storage**: One local SQLite file at `DATABASE_PATH` (default `data/store.db`) in WAL mode with
foreign keys enabled. Twelve tables: `store_settings`, `categories`, `collections`,
`collection_products`, `products`, `product_images`, `product_variants`, `carts`, `cart_lines`,
`orders`, `order_items`, `rate_limit_counters`. No external database, cache, queue, email, or
payment service. Static images live under `public/images/`; self-hosted fonts live in
`src/fonts/`.

**Testing**: Vitest + Testing Library + `jsdom` for pure-domain unit tests, component behaviour
tests, and integration tests against isolated temporary SQLite databases; Playwright for
end-to-end shopper journeys at mobile (390 × 844) and desktop (1440 × 900) viewports plus layout
checks at 320/375/768/1024/1440 px; `@axe-core/playwright` for WCAG 2.2 AA scans; Lighthouse CI
for performance/budget assertions; manual keyboard and screen-reader checklist; documented
usability sessions with at least five first-time shoppers for SC-001 and SC-012; traceability
matrix mapping scenarios, FRs, and SCs to tests or documented manual evidence.

**Target Platform**: Modern evergreen desktop and mobile browsers (latest two major versions of
Chrome, Edge, Firefox, Safari; iOS Safari and Android Chrome), server-rendered from a single
Node.js 24 web service over HTTPS. Viewports: mobile 320–767 px, tablet 768–1023 px, desktop
1024 px and wider. Single market, English language, one store currency.

**Project Type**: Single full-stack web application (one Node service, one repository, one
deployable) in the repository root; not a monorepo and not separate frontend/backend projects.

**Performance Goals**: Lighthouse mobile "good" thresholds on homepage, catalogue, product
details, cart, and checkout: LCP ≤ 2.5 s, CLS ≤ 0.1, TBT ≤ 200 ms as lab proxy for INP ≤ 200 ms,
performance score ≥ 0.90. Initial route JavaScript ≤ 150 KB compressed; total initial transfer
≤ 1 MB compressed on listing and product detail pages; catalogue filter/search/sort interactions
update within 1 second for a catalogue of up to 200 products.

**Constraints**: WCAG 2.2 AA (semantic landmarks, one `h1`, keyboard operability, visible focus,
≥ 4.5:1 text / ≥ 3:1 large text and UI contrast, text + icon for status, live-region
announcements, reduced-motion support); 44 × 44 px minimum touch targets; no horizontal scrolling
or overlap at 320, 375, 768, 1024, 1440 px; Cash on Delivery only with no card/bank/wallet fields
or payment provider; no paid external services, analytics, or third-party scripts; guest checkout
only; server-authoritative validation, pricing, and stock using Zod 4 and parameterized Drizzle
queries; integer minor-unit money formatted by one helper; `fs_cart_id` cookie `HttpOnly`,
`SameSite=Lax`, `Path=/`, `Secure` in production, 30-day lifetime; checkout rate limited to 10
attempts per hashed IP and 100 global per 10 minutes; personal data absent from logs and URLs
(order reference is random); secrets in environment variables with `.env.example` documented;
no admin UI, accounts, email/SMS notifications, discounts, multi-currency, reviews, wishlists,
live tracking, or other out-of-scope features; zero lint/type warnings; TDD mandatory.

**Scale/Scope**: Seven customer-facing route patterns (`/`, `/catalogue`,
`/products/[slug]`, `/cart`, `/checkout`, `/order-confirmation/[reference]`, `/help`) plus global
not-found and error states; four Server Actions (`addToCart`, `changeCartLineQuantity`,
`removeCartLine`, `placeOrder`); 12 database tables; catalogue sized up to 200 products; seed of
16 products across 4 categories and 3 collections; single-store, low-volume MVP traffic on one
Node process.

**Unknowns**: None. All technical unknowns are resolved by decisions R-01 to R-16 in
[research.md](./research.md).

## Constitution Check

_GATE: Must pass before Phase 0 research. Re-check after Phase 1 design._

**Pre-Phase 0 result**: PASS — no violations and no exceptions requested.

| Gate                                                             | Status | How the plan satisfies it                                                                                                                                                                                                                                                                                                                                                                                                                                                   |
| ---------------------------------------------------------------- | ------ | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| **I. User-First Design & Simple Navigation**                     | PASS   | Shared header (logo, categories, search, cart) and footer on every page; all primary journeys reachable from `/` in ≤ 3 interactions (routes contract); itemized cart/checkout with flat fee and COD; plain-language error/empty states with no codes; no overlays or pop-ups; product page includes delivery and returns summary.                                                                                                                                          |
| **II. Responsive Design for Mobile, Tablet & Desktop**           | PASS   | Mobile-first token breakpoints (`xs` 30rem, `md` 48rem, `lg` 64rem, `xl` 80rem); grid 1/2/3/4 columns at <480/480/768/1024 px; collapsed mobile menu below 1024 px; 44 px targets; layouts verified at 320–1440 px; fluid images with fixed aspect ratios.                                                                                                                                                                                                                  |
| **III. Clean, Maintainable & Reusable Code**                     | PASS   | Pure domain modules in `src/features/*`, repositories in `src/db/repositories/*`, shared components in `src/components/*`; token-only styling; no speculative abstraction; dependencies justified in research; secrets only in env; dead code/TODOs prohibited by lint/review.                                                                                                                                                                                              |
| **IV. Accessibility & Usability Standards**                      | PASS   | Semantic HTML and native controls, single `h1` and landmark plan per route, visible focus rings, error summary with focus management, text+icon status, contrast-checked tokens, live regions, reduced-motion CSS, axe checks on every route/state plus manual keyboard/screen-reader checklist.                                                                                                                                                                            |
| **V. Secure Handling of User Data**                              | PASS   | Cart cookie `HttpOnly`/`Secure`/`SameSite=Lax`; Zod validation and Drizzle parameterized queries; no card data fields; checkout rate limiting with HMAC-hashed IPs; PII excluded from logs and URLs; CSP and security headers; secrets in `.env.local`/environment, `.env.example` documented; `npm audit` and secret scan in CI.                                                                                                                                           |
| **VI. Consistent UI/UX & Visual Design**                         | PASS   | Single `@theme` token source for colour, type, spacing, radii, shadow, motion, and breakpoints; shared component inventory with defined variants and states; one term per concept; one money formatter and one date formatter; visible pending states and announcements.                                                                                                                                                                                                    |
| **VII. Performance & Fast Loading**                              | PASS   | Server Components by default with a small, enumerated client-island list; native forms and Server Actions; self-hosted fonts in three files; local images in modern format with dimensions/aspect ratios, eager LCP image and lazy below-fold images; zero third-party scripts; Lighthouse CI enforces LCP ≤ 2.5 s, INP proxy ≤ 200 ms, CLS ≤ 0.1, JS ≤ 150 KB, transfer ≤ 1 MB.                                                                                            |
| **VIII. Test-Driven Development (NON-NEGOTIABLE)**               | PASS   | Red–Green–Refactor tasks per behaviour; Vitest unit/component/integration suites and Playwright E2E/Axe suites written before or alongside production code, with acceptance scenario mapping; deterministic tests using temporary SQLite databases and fixture factories; regression test required for every bug fix; CI runs the full suite.                                                                                                                               |
| **IX. Spec-Driven Development**                                  | PASS   | Plan is derived from the approved `spec.md`; requirements stay WHAT-focused there and implementation details live here; no out-of-scope items are planned; any discovered requirement gap requires updating and re-approving `spec.md` first.                                                                                                                                                                                                                               |
| **X. Approved Specifications & Acceptance Criteria Are Binding** | PASS   | Every FR-001 to FR-065 and SC-001 to SC-012 is mapped to routes/components/actions and verified by tests, budgets, or the documented manual checklist; SC-001 (first-time shopper purchase in under 4 minutes) and SC-012 (find a named product within 30 seconds) are verified through documented usability sessions with at least five first-time shoppers; Definition of Done gates apply per task; deviations or exceptions are prohibited without plan/spec amendment. |
| **Development & Code Quality Standards**                         | PASS   | Stack recorded here and in research and to be summarized in README; single setup path with pinned Node version and lockfile; strict TypeScript, ESLint, Prettier, zero new warnings; Conventional Commits and PR/self-review workflow; README, `.env.example`, design-system doc, accessibility checklist, and decision records planned.                                                                                                                                    |
| **Testing & Quality Gates**                                      | PASS   | Unit, integration, component, E2E, accessibility, and Lighthouse checks defined; CI workflow orders traceability, static checks, unit/integration, E2E, accessibility, performance, security scans, and documentation review; Definition of Done enforced before tasks are complete.                                                                                                                                                                                        |
| **Governance**                                                   | PASS   | No constitutional amendment needed; v1.0.0 applies unchanged. Reviewers verify compliance and traceability; any future deviation requires documented rationale and maintainer approval.                                                                                                                                                                                                                                                                                     |

**Post-Phase 1 re-check**: PASS — all gates remain met after design. The data model adds no PII
beyond the four checkout fields and no payment data; route/UI contracts include no overlays,
third-party scripts, or admin/accounts scope; component and transaction designs stay within the
enumerated structure. No Complexity Tracking exceptions are required.

## Project Structure

### Documentation (this feature)

```text
specs/001-fashion-store-mvp/
├── plan.md                  # This file (/speckit.plan output)
├── spec.md                  # Approved feature specification (source of truth)
├── research.md              # Phase 0: decisions R-01 to R-16
├── data-model.md            # Phase 1: tables, rules, states, seed requirements
├── quickstart.md            # Phase 1: run and validation guide
├── traceability.md          # Created with tests: scenario/FR/SC → test or manual check
├── checklists/
│   └── requirements.md      # Specification quality checklist (16/16)
├── contracts/
│   ├── routes.md            # Route, query, state, cookie, and header contracts
│   ├── server-actions.md    # addToCart, changeCartLineQuantity, removeCartLine, placeOrder
│   └── ui-contracts.md      # Tokens, shared components, states, accessibility rules
└── tasks.md                 # Created by /speckit.tasks (not produced by this plan)
```

Repository-level documentation delivered during implementation: `README.md` (purpose,
prerequisites, single setup path, environment variables, scripts, structure, spec links),
`.env.example`, `docs/design-system.md` (tokens and shared components), `docs/accessibility-
checklist.md` (per-feature manual verification record), `docs/usability-evidence.md` (anonymized
SC-001/SC-012 usability session results), and `docs/image-credits.md` (licence and source notes
for local imagery and fonts). Process assets under `.specify/` and `specs/` are not part of the
runtime application.

### Source Code (repository root)

```text
.
├── .env.example                     # Documented placeholders for every environment variable
├── .gitignore                       # Ignores .env*, node_modules, .next, data/*.db*, coverage, test output
├── .nvmrc                           # 24
├── .prettierrc.json / .prettierignore
├── README.md
├── drizzle.config.ts                # Drizzle migrations config (schema src/db/schema.ts → drizzle/)
├── eslint.config.mjs                # ESLint 9 flat config (Next.js + TypeScript)
├── lighthouserc.json                # Lighthouse CI assertions for performance budgets
├── next.config.ts                   # Security headers, image config, typed routes
├── package.json / package-lock.json # Pinned dependencies and scripts
├── playwright.config.ts             # Mobile + desktop projects, webServer on test DB
├── tsconfig.json                    # strict: true, path alias @/* → src/*
├── vitest.config.ts                 # jsdom environment, setup file, coverage
├── .github/
│   └── workflows/ci.yml             # Static checks, tests, build, E2E/axe, Lighthouse, audits
├── docs/
│   ├── accessibility-checklist.md
│   ├── design-system.md
│   ├── image-credits.md
│   └── usability-evidence.md
├── drizzle/                         # Generated SQL migrations + meta
├── public/images/
│   ├── hero/                        # Local hero image(s), WebP
│   ├── collections/                 # Local collection preview images, WebP
│   └── products/                    # Local product and gallery images, WebP
├── src/
│   ├── app/
│   │   ├── globals.css              # Tailwind 4 import, @theme tokens, base focus/motion styles
│   │   ├── layout.tsx               # SkipLink, Announcer provider, SiteHeader, main, SiteFooter, fonts
│   │   ├── page.tsx                 # Homepage (hero, categories, featured, latest collections)
│   │   ├── error.tsx                # Friendly error boundary ("Try again" + catalogue link)
│   │   ├── not-found.tsx            # Global 404 page
│   │   ├── catalogue/page.tsx       # Catalogue grid, controls, chips, states
│   │   ├── products/[slug]/
│   │   │   ├── page.tsx             # Product details composition
│   │   │   └── not-found.tsx        # "Product not found" state
│   │   ├── cart/page.tsx            # Cart lines, summary, empty/invalid states
│   │   ├── checkout/page.tsx        # Checkout gate, form + order summary
│   │   ├── order-confirmation/[reference]/
│   │   │   ├── page.tsx             # Immutable confirmation view
│   │   │   └── not-found.tsx        # "Order not found" state
│   │   └── help/page.tsx            # Help & Policies sections from store settings
│   ├── components/
│   │   ├── layout/
│   │   │   ├── SiteHeader.tsx       ├── MobileNav.tsx        ├── SearchForm.tsx
│   │   │   ├── CartLink.tsx         ├── SiteFooter.tsx       ├── SkipLink.tsx
│   │   │   └── PageContainer.tsx    └── Breadcrumbs.tsx
│   │   ├── ui/
│   │   │   ├── Button.tsx (+ buttonStyles.ts)  ├── ButtonLink.tsx   ├── Icon.tsx
│   │   │   ├── Price.tsx             ├── StatusBadge.tsx     ├── Alert.tsx
│   │   │   ├── FormField.tsx         ├── TextInput.tsx       ├── Textarea.tsx
│   │   │   ├── Select.tsx            ├── EmptyState.tsx      ├── ErrorSummary.tsx
│   │   │   ├── Announcer.tsx         └── *.test.tsx          # Co-located component tests
│   │   ├── home/
│   │   │   ├── Hero.tsx              └── CategoryCards.tsx
│   │   ├── catalogue/
│   │   │   ├── CatalogueControls.tsx ├── ActiveFilterChips.tsx
│   │   │   └── ProductGrid.tsx       └── ProductCard.tsx
│   │   ├── product/
│   │   │   ├── ProductGallery.tsx    ├── VariantSelector.tsx
│   │   │   └── ProductPurchasePanel.tsx (+ tests)
│   │   ├── cart/
│   │   │   ├── CartLineItem.tsx      ├── QuantityControl.tsx
│   │   │   └── CartSummary.tsx       (+ tests)
│   │   └── checkout/
│   │       ├── CheckoutForm.tsx      ├── OrderSummary.tsx
│   │       └── OrderConfirmation.tsx (+ tests)
│   ├── features/                    # Framework-independent domain rules + Server Actions
│   │   ├── catalogue/
│   │   │   ├── filter.ts            # Pure filter/search/sort and query parsing
│   │   │   └── filter.test.ts
│   │   ├── pricing/
│   │   │   ├── money.ts             # Minor-unit helpers and formatMoney
│   │   │   ├── totals.ts            # Line/subtotal/delivery/total calculations
│   │   │   ├── money.test.ts        └── totals.test.ts
│   │   ├── cart/
│   │   │   ├── domain.ts            # Merge, clamp, validity, availability rules
│   │   │   ├── schema.ts            # Zod schemas for cart action inputs
│   │   │   ├── service.ts           # Cart mutations against repositories/transactions
│   │   │   ├── actions.ts           # "use server" addToCart, changeCartLineQuantity, removeCartLine
│   │   │   └── *.test.ts
│   │   ├── checkout/
│   │   │   ├── schema.ts            # Checkout form Zod schema
│   │   │   ├── order-reference.ts   # FS- + Crockford Base32 generator + tests
│   │   │   ├── place-order.ts       # Transactional order placement core
│   │   │   ├── actions.ts           # "use server" placeOrder
│   │   │   └── *.test.ts
│   │   └── rate-limit/
│   │       ├── rate-limit.ts        # Fixed-window consume + HMAC IP keying
│   │       └── rate-limit.test.ts
│   ├── db/
│   │   ├── schema.ts                # Drizzle tables, indexes, constraints (12 tables)
│   │   ├── client.ts                # better-sqlite3 connection + pragmas
│   │   ├── seed.ts                  # Idempotent seed with edge-case fixtures
│   │   └── repositories/
│   │       ├── settings.ts          ├── catalogue.ts         ├── carts.ts
│   │       ├── orders.ts            └── rate-limit.ts
│   ├── lib/
│   │   ├── env.ts                   # Validated server environment variables
│   │   ├── cookies.ts               # fs_cart_id read/set/clear helpers
│   │   └── format-date.ts           # Single date formatter
│   └── fonts/                       # DM Serif Display + Inter WOFF2 files and OFL licences
└── tests/
    ├── setup/
    │   ├── vitest.setup.ts          # jest-dom, announcer cleanup
    │   └── test-db.ts               # Per-test temp SQLite migrate + seed helpers
    ├── factories/                   # Product/variant/cart/order fixture builders
    ├── integration/
    │   ├── catalogue-repository.test.ts
    │   ├── cart-actions.test.ts
    │   ├── place-order.test.ts      # Replay, rollback, concurrent token, rate limits
    │   ├── rate-limit.test.ts
    │   └── pages.test.tsx           # Homepage/cart/checkout/help/confirmation render states
    └── e2e/
        ├── catalogue.spec.ts        # US1: search/filter/sort/combos/no-results/a11y
        ├── home.spec.ts             # US2: hero, featured, collections, category links
        ├── product.spec.ts          # US3: gallery, variants, add, stock limits, out-of-stock, 404
        ├── cart.spec.ts             # US4: merge, quantity, remove, persistence, invalid line
        ├── checkout.spec.ts         # US5: validation, COD, confirmation, idempotent refresh
        ├── help.spec.ts             # US6: footer link, sections, fee consistency
        ├── responsive.spec.ts       # No overflow at 320/375/768/1024/1440 + 44px targets
        └── accessibility.spec.ts    # Axe scans across routes/states, keyboard journeys
```

**Structure Decision**: Use **Option 1 — a single full-stack web application** rooted in this
repository, built with Next.js App Router. Route files in `src/app/` stay thin and compose shared
components; all visual-system pieces live once in `src/components/`; all business rules live in
pure modules under `src/features/`; all SQL and row mapping lives in `src/db/`. Unit and
component tests sit next to the code they test; cross-cutting integration and Playwright suites
live under `tests/`. This gives one deployable, one language, one lockfile, shared validation
schemas between form and action, and a single `npm run verify`/CI path, while keeping domain
logic and data access independently testable for future administration features. No separate
backend, frontend, mobile, or package workspace is needed for the MVP.

## Complexity Tracking

No constitutional violations or exceptions were identified before Phase 0 or after Phase 1
design. No added structural complexity requires justification, and no Complexity Tracking
entries are required.

| Violation | Why Needed | Simpler Alternative Rejected Because |
| --------- | ---------- | ------------------------------------ |
| None      | —          | —                                    |
