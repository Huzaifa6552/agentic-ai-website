# Research: Fashion Store MVP

**Feature**: [spec.md](./spec.md) | **Plan**: [plan.md](./plan.md) | **Date**: 2026-12-20

## Purpose

This document records the technical decisions behind the implementation plan for the Fashion
Store MVP, why each was chosen, and which alternatives were rejected. All fields of the plan's
Technical Context are resolved; no unresolved clarification items remain.

The project constraints that shape every decision are: a beginner-friendly, maintainable
codebase; no external paid services; Cash on Delivery only (no card data, no payment provider);
mobile-first responsive and WCAG 2.2 AA accessible pages; the constitution's performance budgets
(initial route JavaScript ≤ 150 KB compressed, ≤ 1 MB initial transfer for listing and product
pages, "good" Core Web Vitals on mobile); and test-driven, spec-driven delivery.

## Decision Summary

| ID   | Topic                           | Decision                                                                             |
| ---- | ------------------------------- | ------------------------------------------------------------------------------------ |
| R-01 | Framework and rendering         | Next.js 16+ App Router, React 19+ Server Components, Server Actions                  |
| R-02 | Language, runtime, dependencies | TypeScript strict, Node.js 24 LTS, small pinned dependency set                       |
| R-03 | Styling and design tokens       | Tailwind CSS 4 `@theme` tokens plus shared React components                          |
| R-04 | Data layer                      | SQLite file via Drizzle ORM and better-sqlite3; server-only repositories             |
| R-05 | Cart identity and storage       | Server-side guest cart in SQLite, keyed by an opaque `HttpOnly` cookie               |
| R-06 | Money                           | Integer minor units everywhere; Intl formatting at the view boundary                 |
| R-07 | Validation and forms            | Zod 4 schemas shared by server and client; progressive-enhancement forms             |
| R-08 | Catalogue querying              | URL query parameters; pure in-memory filter/search/sort over the full catalogue      |
| R-09 | Order integrity                 | One SQLite transaction, guarded stock decrement, idempotency token, random reference |
| R-10 | Rate limiting and privacy       | SQLite fixed-window counters; minimal checkout data; no PII in logs or URLs          |
| R-11 | Accessibility                   | Semantic HTML first, tested patterns for menu, images, forms, and announcements      |
| R-12 | Performance                     | Server-first rendering, minimal client islands, self-hosted fonts, optimized images  |
| R-13 | Testing and TDD                 | Vitest + Testing Library; Playwright + axe; Lighthouse CI; traceability matrix       |
| R-14 | Assets and sample content       | Free local imagery and fonts, idempotent seed with edge-case products                |
| R-15 | Tooling and CI                  | ESLint, Prettier, TypeScript, npm scripts, GitHub Actions gates                      |
| R-16 | Environment and deployment      | One Node service with a persistent disk; environment-based configuration             |

## Decisions

### R-01. Application framework and rendering

- **Decision**: Build one full-stack **Next.js (App Router, v16+)** application with **React 19+**
  Server Components as the default rendering model and **Server Actions** for all mutations.
  Client Components are limited to small interactive islands: the mobile navigation menu, the
  product variant selector, catalogue controls that need immediate behaviour, the cart line
  quantity controls with pending states, and status announcements.
- **Rationale**: Server rendering delivers complete, accessible HTML on first load and keeps
  client JavaScript small enough for the 150 KB budget. Server Actions plus plain HTML forms let
  the core journeys (add to cart, change quantity, remove a line, place an order) work with very
  little client code, keep validation and pricing on the server, and avoid building a separate
  API tier. Next.js provides file-based routing, route-level code splitting, built-in image and
  font optimization, metadata support, and a large beginner-friendly documentation base.
- **Alternatives considered**:
  - _SvelteKit_: excellent performance and small output, but a smaller ecosystem and fewer
    beginner resources; the team's familiarity advantage favours Next.js.
  - _Separate single-page-app frontend plus REST API_: doubles the number of moving parts,
    sends more JavaScript, and requires duplicating validation and auth-safe pricing logic on
    both sides.
  - _Traditional server-rendered framework with minimal JavaScript_: viable, but interactive
    cart and variant behaviour would be hand-built without the component ecosystem the shared
    design system relies on.

### R-02. Language, runtime, and dependencies

- **Decision**: **TypeScript 5.x in strict mode** on **Node.js 24 LTS**, package manager **npm**
  with a committed lockfile, runtime version pinned in `.nvmrc` and `package.json` `engines`.
  Production dependencies are limited to: `next`, `react`, `react-dom`, `zod`,
  `drizzle-orm`, `better-sqlite3`, `sharp` (used by Next.js image optimization), and
  `tailwindcss` (build-time). Development dependencies: `typescript`, `@types/*`, `eslint`,
  `eslint-config-next`, `prettier`, `prettier-plugin-tailwindcss`, `vitest`,
  `@vitejs/plugin-react`, `jsdom`, `@testing-library/react`, `@testing-library/user-event`,
  `@testing-library/jest-dom`, `@playwright/test`, `@axe-core/playwright`, `tsx`,
  `@lhci/cli`, and `drizzle-kit`.
- **Rationale**: One language across UI, actions, and data access keeps the codebase approachable
  for beginners. Strict mode catches entire classes of defects. Each dependency has a single,
  clear job and is free, open source, and actively maintained.
- **Alternatives considered**:
  - _Prisma instead of Drizzle_: larger runtime and generated client; Drizzle's SQL-like schema
    is more transparent for beginners and the better-sqlite3 driver is lighter for a
    single-process MVP.
  - _`node:sqlite` built-in module_: promising but newer and less battle-tested with Drizzle on
    Node 24; better-sqlite3 is mature and synchronous, which simplifies transactions.
  - _pnpm or yarn_: fine choices, but npm ships with Node and removes one install step.
  - _TypeScript `any` escapes_: prohibited; lint and type checks fail on unsafe access.

### R-03. Styling and design tokens

- **Decision**: **Tailwind CSS 4** with the design system defined once in
  `src/app/globals.css` using CSS custom properties and the `@theme` block: colour roles
  (background, surface, ink, muted ink, border, brand, brand-strong, accent, danger, success,
  focus), a fluid type scale, spacing steps, radii, shadows, and breakpoints (`xs` 30rem,
  `md` 48rem, `lg` 64rem, `xl` 80rem). Shared components in `src/components` consume tokens only;
  raw colour or spacing values are not permitted inside page or component class lists.
- **Rationale**: Tailwind 4's CSS-first `@theme` gives a single token source without a separate
  config file, generates only the utilities actually used, and works naturally with Server
  Components. The breakpoints align with the specification's 480 px grid step and the
  mobile/tablet/desktop bands. A small editorial fashion palette and system-font fallback make
  the store look intentional while staying fast.
- **Alternatives considered**:
  - _CSS Modules_: clean scoping, but design tokens and responsive rhythm would be repeated
    across files and harder to audit for consistency.
  - _Component library (shadcn/ui, MUI, Chakra)_: adds a dependency layer and default visual
    identity; the MVP has a small, well-defined component set that is simpler to own directly.
  - _Styled-components or Emotion_: runtime CSS-in-JS increases client JavaScript and conflicts
    with the Server Component default.

### R-04. Data layer and access boundaries

- **Decision**: **SQLite** through **Drizzle ORM** and `better-sqlite3`, stored in a single file
  (`data/store.db`, overridable with `DATABASE_PATH`). Schema is declared in
  `src/db/schema.ts`, connection and pragmas (`journal_mode = WAL`, `foreign_keys = ON`,
  `busy_timeout`) in `src/db/client.ts`, and migrations under `drizzle/`. All SQL is confined to
  repositories in `src/db/repositories/`; pages and Server Actions call those repositories and
  never write SQL. Business rules live in pure modules under `src/features/*` with no database
  or framework imports.
- **Rationale**: SQLite needs no external service or paid hosting, satisfies "no external paid
  services", and gives real transactions for stock and order integrity. Drizzle keeps queries
  parameterized, typed, and readable. Isolating data access behind repositories makes unit
  testing with an in-memory database trivial and keeps open the option to move to a
  client-server database later without touching UI or domain logic.
- **Alternatives considered**:
  - _PostgreSQL_: stronger concurrency, but requires a hosted service or local server; overkill
    for a single-store MVP and adds setup friction for beginners.
  - _JSON files on disk_: no transactions or referential integrity; unsafe for stock decrements
    and concurrent order placement.
  - _Prisma_: powerful, but heavier toolchain and less direct control over SQLite transactions.
  - _SQLite accessed directly from components_: fast to write, but tangles data access with UI
    and makes testing harder.

### R-05. Cart identity and storage

- **Decision**: A **server-side guest cart stored in SQLite** (`carts`, `cart_lines`). The
  browser receives an opaque, random 128-bit cart identifier in a cookie named `fs_cart_id`
  with `HttpOnly`, `Secure` (except explicit local HTTP development override), `SameSite=Lax`,
  `Path=/`, and a 30-day `Max-Age`. A cart row stores `created_at`, `last_activity_at`, an
  optional expiry, and a checkout status. Cart lines are unique on `(cart_id, variant_id)` and
  hold a quantity. Empty carts older than 30 days and their lines are removed by an
  opportunistic cleanup on cart reads or writes. A successful order deletes the cart row and
  clears the cookie, and the placed order retains the checkout token so a retry resolves to the
  same order. No cart is created until the shopper first mutates a cart.
- **Rationale**: The specification requires the cart to survive navigation and refresh on the
  same device (FR-036) without accounts. Keeping it server-side means stock, current price, and
  availability are re-checked on every read with no stale browser copy (FR-038), and the total
  and header count can be rendered on the server (FR-035). `HttpOnly` prevents script access to
  the cart token; a random identifier is unguessable and carries no personal data. Storing the
  cart in SQLite keeps the header count working with JavaScript disabled and in Server
  Components.
- **Alternatives considered**:
  - _`localStorage` cart_: would require a client-side store, delay the header count and cart
    page render, risk stale prices, and fail accessibility/server-render simplicity.
  - _Signed cookie containing the whole cart_: cookie size limits, no server-side query for
    totals, and re-signing on every change make it more complex than one indexed table.
  - _Browser session only_: would lose the cart on browser restart and is weaker than the
    30-day persistence the spec's assumption implies.

### R-06. Money handling

- **Decision**: Store and calculate all monetary amounts as **integers in minor units** (for the
  configured currency, cents/pence). `store_settings` holds `currency_code`,
  `currency_locale`, `delivery_fee_minor`, and display metadata. Product prices are
  `price_minor`. Domain functions in `src/features/pricing` take and return integer minor units
  and compute line totals as `unitPriceMinor * quantity`, subtotal as the sum of valid line
  totals, and total as `subtotalMinor + deliveryFeeMinor`. Formatting happens only in the
  presentation helper `formatMoney(minor, settings)` using `Intl.NumberFormat` with fixed
  two-decimal display and currency symbol placement, with a non-breaking space as needed.
- **Rationale**: Integer arithmetic eliminates floating-point rounding defects in totals
  (SC-004). A single formatting helper guarantees one price format everywhere (FR-034, FR-061).
  Keeping currency metadata in store settings supports the single-currency assumption without
  hard-coding a symbol in components.
- **Alternatives considered**:
  - _Floating-point dollars_: rejects due to rounding errors such as `0.1 + 0.2`.
  - _Decimal.js or big.js_: correct, but an extra dependency and slower than integer arithmetic
    for values that never need fractional cents.
  - _Formatting in each component_: inconsistent symbols and separators; violates FR-061.

### R-07. Validation and forms

- **Decision**: Define **Zod 4 schemas** in `src/features/checkout/schema.ts` for the checkout
  form and in `src/features/cart/schema.ts` for cart mutations. The checkout schema enforces:
  full name (trimmed, 1–100 characters), email (trimmed, valid format, at most 254 characters),
  phone (trimmed, 7–15 digits after allowing spaces, hyphens, parentheses, and one leading `+`),
  delivery address (trimmed, 1–500 characters), and checkout token (UUID). The same schema runs
  in the browser for immediate feedback and on the server before any write; the server result
  is authoritative. Forms are native `<form>` elements with labelled controls, `aria-invalid`,
  `aria-describedby` error links, and an error summary rendered in the DOM; on validation
  failure, focus moves to the first invalid field. All form fields carry `autoComplete`
  attributes. Checkout fields are never prefilled from URLs.
- **Rationale**: One schema shared between client and server removes drift and keeps all rules
  testable as pure units. Progressive enhancement lets forms submit even before hydration;
  Server Actions return structured field errors when JavaScript is active. Native form semantics
  provide the strongest screen-reader and keyboard support.
- **Alternatives considered**:
  - _HTML validation only_: bypassable and cannot produce the required field-level summaries or
    preserve entries across server responses.
  - _Server-side validation only_: correct but slower feedback; sharing the schema costs little.
  - _React Hook Form or Formik_: unnecessary client dependency for four fields and full-page
    submit; plain form state plus Server Action results is smaller.

### R-08. Catalogue filtering, search, and sorting

- **Decision**: Catalogue state lives in the URL query string: `category` (category slug),
  `collection` (collection slug), `q` (search text), and `sort` (`recommended` default,
  `price-asc`, `price-desc`). `GET /catalogue` with a plain HTML form performs the query; a small
  client component may enhance it with auto-submit and a pending indicator. The server loads the
  full catalogue once per request (at most 200 products, each with category, primary image, and
  min/max price) and applies a **pure function** `filterAndSortProducts(products, criteria)`
  from `src/features/catalogue/filter.ts`. Rules: `q` is trimmed, lower-cased, and matched as a
  literal substring of `product.name`; unknown `category` or `collection` values yield zero
  results with a clear filter chip so shoppers can clear them; `recommended` orders by
  `display_order` then name; price sorts order by price ascending/descending with ties broken by
  name A–Z using `localeCompare`. Result count and active filters are rendered from the same
  derived result. Changing a filter preserves the other criteria. A hidden `collection` input
  keeps the collection scope when a category is chosen inside a collection view.
- **Rationale**: With a catalogue capped at 200 products (spec Assumptions), loading all summary
  rows and filtering in memory is far simpler than dynamic SQL composition, avoids injection and
  escaping concerns in LIKE patterns, treats `%` and `_` as literal characters automatically
  (Edge Cases), and is trivially unit-testable without a database. URL state makes results
  shareable, bookmarkable, back-button friendly, and fully server-rendered.
- **Alternatives considered**:
  - _SQL `LIKE` filtering_: requires escaping `%`, `_`, and `\`; adds query-builder complexity for
    no measurable gain at 200 products.
  - _Client-side filtering of an embedded product JSON_: would ship the whole catalogue in the
    client bundle and duplicate logic; also breaks without JavaScript.
  - _Full-text search index (FTS5)_: supports richer search than the spec requires (advanced
    search is explicitly out of scope).
  - _"Clear all" semantics_: a single clear action resets `category`, `collection`, and `q`
    while leaving `sort` at its default or preserving it; the contract defines the exact URL.

### R-09. Order placement integrity, idempotency, and reference

- **Decision**: `placeOrder` performs all work in **one synchronous SQLite transaction**:
  1. Validate input and the `checkoutToken` (a UUID rendered into the checkout page and stored
     with the cart).
  2. If an order already exists for that cart and `checkout_token`, return that order's
     reference (idempotent retry after a double submit or refresh).
  3. Load the cart and every line with its variant, product, and stock; recompute all line
     totals, subtotal, delivery fee from `store_settings`, and total. If the cart is empty or
     any line has an unavailable variant or `quantity > stock`, abort with no writes and return
     a structured failure naming the affected item(s).
  4. For each line, run a guarded decrement:
     `UPDATE product_variants SET stock = stock - :qty WHERE id = :variantId AND stock >= :qty`.
     If `changes !== 1`, throw a domain failure that rolls back the transaction.
  5. Insert the `orders` row with a generated reference and insert immutable `order_items`
     snapshots (product name, size, colour, unit price, quantity, line total). Delete the cart
     row (cascading its lines) and clear the `fs_cart_id` cookie.
  6. Commit, then redirect (HTTP 303) to `/order-confirmation/[reference]`. The order's unique
     `checkout_token` prevents a second transaction from inserting a duplicate; a retry with the
     same token finds the existing order first and redirects to it.
     The order reference format is `FS-` followed by **10 characters from Crockford Base32**
     (excluding I, L, O, U) generated from 64 random bits via `crypto.randomBytes`, giving about
     1.1e15 combinations; a unique index on `orders.reference` and a short retry loop handle the
     vanishingly unlikely collision. A dedicated `checkout_blocked` cart/order relation is not
     needed. On success the action redirects (303) to `/order-confirmation/[reference]`, which
     reads the order by reference and shows the stored snapshot; the confirmation route does not
     require the cart cookie, so refreshing continues to show the same order. "Place Order"
     disables while pending, and the checkout page token is regenerated whenever the cart is
     opened fresh after a completed order.
- **Rationale**: A single transaction gives all-or-nothing semantics for stock and order
  (FR-044, FR-047). The guarded update prevents overselling even under concurrent requests.
  Storing an idempotency token with the order makes duplicate clicks/retries return the same
  order rather than fail or duplicate (FR-045). Random non-sequential references avoid leaking
  order volume and are easy to read aloud. Order items snapshot prices and product details so
  later catalogue changes never alter historical orders (FR-048).
- **Alternatives considered**:
  - _Check stock then update separately_: race condition between check and write.
  - _Reserve stock when adding to cart_: the spec explicitly says stock is not reserved in
    carts; reservations need expiry and cleanup complexity.
  - _Sequential numeric order numbers_: leak order volume and are guessable; easy to enumerate
    confirmation pages.
  - _Two-phase order state (Pending then Confirmed)_: adds a state machine with no shopper
    benefit for a synchronous local transaction; kept out of scope.

### R-10. Rate limiting, security, and privacy

- **Decision**: Checkout submissions (`placeOrder`) are protected by a **SQLite-backed
  fixed-window rate limiter** keyed by a keyed hash of the client IP (HMAC-SHA-256 with a
  server secret, never storing raw IPs): maximum **10 attempts per 10 minutes** per hashed IP
  plus a global cap of 100 attempts per 10 minutes; exceeding the limit returns a plain-language
  "Please wait a few minutes before trying again" message and does not reveal limits in
  technical terms. Counters live in `rate_limit_counters` with an expired-row cleanup on each
  check. `checkout_token` and `cart_id` are validated as UUIDs before use. Security headers are
  configured in `next.config.ts`: `Content-Security-Policy` (self-only scripts/styles/images/
  fonts plus `data:` images), `X-Content-Type-Options: nosniff`,
  `Referrer-Policy: strict-origin-when-cross-origin`, `Permissions-Policy`, and
  `Strict-Transport-Security` in production. No PII is written to logs; errors log a short
  message and correlation id only. Checkout requests use POST Server Actions with same-origin
  checks built into Next.js. Environment variables: `DATABASE_PATH`, `CART_COOKIE_SECURE`
  (default true in production), `RATE_LIMIT_SECRET`, `NEXT_PUBLIC_SITE_URL`. Card/bank/wallet
  fields do not exist in the UI or schema.
- **Rationale**: The constitution requires rate-limited checkout and safe secret handling;
  hashing the IP avoids storing personal data in the limiter table. A SQLite limiter needs no
  external service (no paid Redis) and survives restarts. Same-origin Server Actions plus
  parameterized queries through Drizzle cover CSRF and injection basics.
- **Alternatives considered**:
  - _In-memory limiter_: resets on restart and is wrong when the app runs multiple processes.
  - _Edge/CDN rate limiting_: depends on the hosting provider and can be added later; the app
    must be safe on its own.
  - _Cookies or CAPTCHA_: CAPTCHA requires an external service and hurts accessibility; cart
    cookie identity alone is trivially reset by a shopper clearing cookies.
  - _Storing raw IPs_: unnecessary personal data; keyed hashing is enough for abuse control.

### R-11. Accessibility implementation standard

- **Decision**: Accessibility is built on semantic HTML: one `<header>` with a skip link to
  `#main`, `<nav aria-label="Primary">`, `<main id="main">` per page, one `<h1>`, and
  `<footer>`. The mobile menu is a native `<details>`/`<summary>` element (or a disclosure
  button with `aria-expanded` and `aria-controls`) so it works with keyboard and touch and
  without JavaScript; its label reads "Menu". Product cards use one link wrapping the image and
  title, with no nested interactive controls. Form fields have visible `<label>`s, errors are
  linked with `aria-describedby`, and an error summary with focus management follows GDS
  patterns. Stock and status information is always conveyed by text plus icon/pattern, never by
  colour alone. Announcements use a polite live region that is always mounted and text-updated
  (so screen readers detect the change) for cart count updates and action confirmations; an
  assertive `role="alert"` is used for form validation summary after submission. Focus-visible
  rings use a token with at least 3:1 contrast. `prefers-reduced-motion` turns off transitions.
  A `CartCount` in the header shows the number visually and in hidden text ("Shopping cart, 3
  items"). The focus target after adding to cart remains on/near the product controls, and the
  confirmation message includes a link to the cart. Manual keyboard checklists are kept in
  `docs/accessibility-checklist.md`.
- **Rationale**: Native elements provide keyboard, screen-reader, and touch behaviour for free
  and are less error-prone than custom ARIA widgets. Always-mounted live regions avoid a common
  screen-reader bug where dynamically inserted regions are not announced.
- **Alternatives considered**:
  - _Custom dropdown menu with `role="menu"`_: `menu` is for application menus; a disclosure
    with links is the right pattern for site navigation and is simpler to get right.
  - _Toast-only feedback_: toasts are easy to miss and need careful focus handling; inline
    status blocks with live-region announcements are more robust.

### R-12. Performance strategy

- **Decision**: Pages are Server Components by default; the only `"use client"` files are
  `MobileNav` (disclosure enhancement if not using native details), `ProductPurchasePanel`
  (size/colour selection and add-to-cart pending state), `CatalogueControls` (pending indicator
  and debounced auto-submit), `CartLineItem` (quantity controls with pending state),
  `CheckoutForm` (inline validation and pending state), and the `Announcer` live region hook.
  Fonts are loaded with `next/font/local` — one display face in a single weight and one text
  face in two weights (regular, semibold), self-hosted in `src/fonts`, `display: swap`, with
  metrics-adjusted fallbacks. Images are local source assets converted to WebP by a build-time
  script or served via `next/image` from `public/images`; product cards use a fixed aspect-ratio
  container with `sizes` set for the grid so only appropriate widths load, the LCP hero image is
  marked `priority`/`fetchPriority="high"` and preloaded, and all below-fold images are lazy by
  default. No third-party scripts, analytics, or tag managers are included. Route segments stay
  small; shared components are tree-shaken. Budget verification: `npm run build` prints route
  first-load JS, and Lighthouse CI asserts the performance budgets against
  `/`, `/catalogue`, `/products/[slug]`, `/cart`, and `/checkout`.
- **Rationale**: Server Components and native forms keep the shipped JavaScript close to React
  plus a few small islands, well under 150 KB compressed. Self-hosted fonts and local images
  eliminate third-party connections and satisfy "no external paid services". Fixed aspect
  ratios protect CLS.
- **Alternatives considered**:
  - _Remote Google Fonts or stock-image CDNs_: extra connections, privacy considerations, and
    possible paid tiers.
  - _Client-side data fetching_: adds loading states and JavaScript; server rendering is better
    for initial LCP.
  - _Carousel library for product images_: unnecessary weight; a thumbnail button strip with
    the main image is enough for the MVP.

  - _Carousel library for product images_: unnecessary weight; a thumbnail button strip with
    the main image is enough for the MVP.

### R-13. Testing strategy and TDD workflow

- **Decision**: **Vitest** with `jsdom` and React Testing Library for unit and component
  tests, **Playwright** for end-to-end journeys (Chromium, plus WebKit and Firefox on the
  desktop shard if CI budget allows; minimum Chromium at 390×844 mobile and 1440×900 desktop),
  and **@axe-core/playwright** for automated accessibility scans. Lighthouse CI runs against a
  production build on the homepage, catalogue, product details, cart, and checkout. A
  traceability matrix `specs/001-fashion-store-mvp/traceability.md` maps every user story
  acceptance scenario, FR, and SC to the test files or documented manual checks that prove it.
  The TDD cycle is enforced by workflow, not tooling: each task names the failing test first
  (for example `src/features/pricing/pricing.test.ts`), then the implementation. Pure-domain
  units test pricing, cart rules, filter/search/sort, validation schemas, checkout state
  machine, and order-reference generation. Integration tests run against a temporary SQLite
  database created per test file (`:memory:` or a unique temp file) and call Server Actions or
  repositories directly with a fake cookie jar, covering add/merge/limit, remove, stock
  changes, checkout validation, idempotent retries, rollback on insufficient stock, and rate
  limiting. Component tests cover keyboard/ARIA behaviour of variant selection, cart controls,
  and the error summary with focus.
- **Rationale**: Vitest shares the Vite/TypeScript toolchain, runs fast, and tests pure modules
  with almost no setup. Playwright supplies real-browser keyboard, focus, responsive-layout, and
  no-JavaScript checks. Mapping tests to requirement IDs keeps the constitution's traceability
  gate auditable and catches unrequested behaviour.
- **Alternatives considered**:
  - _Jest_: heavier configuration with ESM and TypeScript; Vitest is simpler and faster.
  - _Cypress_: excellent DX, but Playwright's multi-browser, mobile viewport, and tracing tools
    fit the required desktop/mobile journey checks better without a paid dashboard.
  - _Testing all behaviour through E2E only_: too slow and too coarse for pricing and stock
    edge cases; unit and integration layers give faster failure diagnosis.

### R-14. Assets and sample content

- **Decision**: Ship **16 seeded products** across **4 categories** (Women, Men, Accessories,
  Footwear) and **3 collections** (for example "New Season Essentials", "Weekend Edit", "Timeless
  Basics") to satisfy and exceed the minimum of 12 products, 3 categories, and 2 collections.
  Product imagery is generated locally as tasteful, clearly labelled placeholder fashion
  photography-style SVG/WebP assets (or free-licensed local images with licence notes in
  `docs/image-credits.md`) stored under `public/images/products/`; every image has recorded
  width, height, and meaningful alt text in the database. Fonts are free/open-licensed
  (SIL OFL) files stored in `src/fonts` with their licence files. The seed script
  `src/db/seed.ts` is idempotent: it upserts store settings, categories, collections, products,
  images, and variants by stable natural keys/slugs, never overwriting existing order rows, and
  clears nothing. The seed deliberately covers edge cases: one fully out-of-stock product, one
  product with a single size and single colour, one product with partial size/colour stock,
  two products with equal prices, long product names and descriptions, a product in two
  collections, and featured flags on up to eight products. Store settings and Help & Policies
  content are seeded records editable in SQL without code changes.
- **Rationale**: Seeded edge-case data makes acceptance scenarios demonstrable and gives E2E
  tests stable fixtures. Local, licence-friendly images and fonts satisfy the no-paid-services
  constraint and the performance budget.
- **Alternatives considered**:
  - _Remote stock photos_: external dependency, licence ambiguity, and extra network cost.
  - _Hard-coded product arrays in components_: violates FR-063/FR-065 structured data
    requirement.
  - _Minimal 12 products with homogeneous data_: would not exercise out-of-stock, equal-price,
    single-option, or partial-stock requirements.

### R-15. Tooling, scripts, and continuous integration

- **Decision**: npm scripts: `dev`, `build`, `start`, `lint`, `format`, `format:check`,
  `typecheck`, `test`, `test:watch`, `test:e2e`, `test:a11y` (covered by E2E axe tags),
  `test:perf`, `db:generate`, `db:migrate`, `db:seed`, `db:setup` (migrate + seed),
  `db:reset` (delete local DB, migrate, seed), and `verify` (format:check + lint + typecheck +
  test + build). ESLint 9 flat config with `eslint-config-next` and TypeScript rules;
  Prettier handles formatting including Tailwind class sorting. GitHub Actions workflow
  `.github/workflows/ci.yml` runs on pull requests: install from lockfile, `format:check`,
  `lint`, `typecheck`, `test`, `build`, Playwright install + `test:e2e`, Lighthouse CI, and
  `npm audit --audit-level=high` plus gitleaks secret scan. `playwright.config.ts` starts the
  production server on a dedicated test database seeded fresh, retries 0 locally and 1 in CI,
  and stores traces on failure. `lighthouserc.json` asserts performance ≥ 0.90 (or the budget
  thresholds), accessibility = 1.0 error-free for serious/critical, LCP ≤ 2.5 s, CLS ≤ 0.1,
  TBT ≤ 200 ms as the lab proxy for INP, and initial route JS ≤ 150 KB (gzip) via
  `budgets.json`/Lighthouse resource audits.
- **Rationale**: One `npm run verify` gives a beginner a single local definition of done, while
  CI enforces the constitution's ordered gates. Everything is free and runs on GitHub-hosted
  runners.
- **Alternatives considered**:
  - _Turborepo/Nx monorepo tooling_: unnecessary for a single app.
  - _Husky pre-commit hooks_: convenient but easy to bypass; CI remains the authority, and hooks
    can be added later.
  - _Vercel-only checks_: vendor lock-in for gates; GitHub Actions keeps the checks portable.

### R-16. Environment, configuration, and deployment target

- **Decision**: The deliverable is one Node.js web service with a persistent SQLite file and a
  writable `data/` directory. Local development runs `npm install`, copy `.env.example` to
  `.env.local`, `npm run db:setup`, `npm run dev` on `http://localhost:3000`. `.env.example`
  documents `DATABASE_PATH=./data/store.db`, `NEXT_PUBLIC_SITE_URL=http://localhost:3000`,
  `CART_COOKIE_SECURE=false` (development only), and `RATE_LIMIT_SECRET=replace-with-random-
hex`. In production the app builds with `npm run build` and starts with `npm start` behind
  HTTPS; `CART_COOKIE_SECURE=true`, `RATE_LIMIT_SECRET` is a 32+ byte random secret, and the
  database file lives on a persistent volume backed up periodically. Any Node-compatible host
  works (a small VPS, Fly.io with a volume, Railway, or similar); the plan does not commit to a
  specific vendor. README documents setup, scripts, environment variables, project structure,
  and links to the specs. Significant decisions live in this research file and the plan. `.env*`
  files are gitignored except `.env.example`; build output, `node_modules`, and `data/*.db*` are
  ignored.
- **Rationale**: SQLite plus one Node process is the cheapest and simplest deployment that
  meets the MVP's scale (≤ 200 products, small store traffic), uses no paid services, and keeps
  the project beginner-friendly. A single environment contract makes local and production
  behaviour identical apart from secrets and HTTPS.
- **Alternatives considered**:
  - _Serverless functions with SQLite/Turso_: external service and connection limits; the
    synchronous SQLite transaction model fits a long-lived Node process better.
  - _Container-only deployment with Docker_: optional packaging, not required for the MVP;
    documented later if needed.
  - _Checking in seeded DB file_: data and code would drift; migrations plus idempotent seed
    give repeatable setup.

## Unresolved Unknowns

None. Every item in the plan's Technical Context is resolved by decisions R-01 to R-16, and no open
question remains. All choices respect the constitution's performance, accessibility, security,
and testing gates without exceptions.
