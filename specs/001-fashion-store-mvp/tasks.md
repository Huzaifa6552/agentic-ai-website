# Tasks: Fashion Store MVP

**Input**: Design documents from `/specs/001-fashion-store-mvp/`

**Prerequisites**: `plan.md`, `spec.md`, `research.md`, `data-model.md`, `contracts/routes.md`, `contracts/server-actions.md`, `contracts/ui-contracts.md`, `quickstart.md`

**Tests**: REQUIRED — strict TDD is non-negotiable (Constitution VIII). Every task whose description starts with `TEST` writes automated tests FIRST and MUST be run and confirmed failing (red) before the implementation task it guards. Implementation tasks (`IMPL`) exist only after their tests. Static assets (`ASSET`), generated migrations, test infrastructure (`TEST-INFRA`), and tooling configuration are the only stated TDD exceptions; they are covered by contract or smoke tests where noted.

**Organization**: Tasks are grouped by user story so each story is an independently completable and testable increment. Tasks are one line each in strict checklist format: `- [ ] Tnnn [P?] [USx?] Description with file path (depends on ...; refs)`.

## Format: `[ID] [P?] [Story] Description`

- **[P]**: Parallelizable with other `[P]` tasks because it writes a different file and has no dependency on an incomplete task.
- **[Story]**: Story label required on every User Story phase task (`[US1]`–`[US6]`); omitted in Setup, Foundational, and Polish phases.
- **TEST/IMPL prefix**: `TEST` tasks are written and confirmed failing before the `IMPL` tasks they cover; `TEST-INFRA`/`ASSET`/`DOC`/`SETUP`/`VALIDATE`/`CLEANUP` identify non-feature work.
- **Citations**: Constraints that originate in `data-model.md` are cited as `data-model.md` plus the exact `table.field` token in the implementing task instead of restating them.

## Path Conventions

Single full-stack Next.js App Router application at repository root: routes in `src/app/`, shared components in `src/components/`, pure domain and Server Actions in `src/features/`, database code in `src/db/`, utilities in `src/lib/`, static imagery/fonts in `public/images/` and `src/fonts/`, co-located unit/component tests beside code, shared integration/E2E tests under `tests/`, docs under `docs/`, Drizzle SQL under `drizzle/`, and CI in `.github/workflows/ci.yml`.

## Phase 1: Setup (Shared Infrastructure)

**Purpose**: Initialize the single full-stack project, toolchain, and quality gates.

**TDD note**: Setup tasks create configuration only; they are verified by scripts running and are exempt from test-first generation.

- [x] T001 SETUP — Create repository scaffolding and Node 24 version pin in `.nvmrc`, `.gitignore`, and base folders `src/app`, `src/components`, `src/features`, `src/db`, `src/lib`, `src/fonts`, `public/images`, `tests`, `docs`, `drizzle/` (depends on none; plan.md Project Structure; R-01, R-14).
- [x] T002 SETUP — Initialize `package.json` with pinned dependencies from plan.md/research.md R-01–R-16 (Next.js 16+, React 19+, TypeScript strict, Tailwind CSS 4, Zod 4, Drizzle ORM, better-sqlite3, sharp, tsx, Vitest/RTL/jsdom, Playwright/axe, Lighthouse CI, ESLint/Prettier) and scripts `dev`, `build`, `start`, `lint`, `typecheck`, `test`, `test:e2e`, `db:generate`, `db:migrate`, `db:seed`, `lighthouse`; generate `package-lock.json` (depends on T001; quickstart.md npm scripts).
- [x] T003 [P] SETUP — Configure strict TypeScript and Next.js in `tsconfig.json` (`strict`, `@/*` alias) and `next.config.ts` (typed routes, image configuration, `poweredByHeader: false`, baseline security headers CSP/HSTS-in-production/X-Content-Type-Options/Referrer-Policy/Frame-Options/Permissions-Policy) (depends on T002; plan.md Technical Context; contracts/routes.md Security Headers).
- [x] T004 [P] SETUP — Configure ESLint flat config and Prettier with Tailwind plugin in `eslint.config.mjs`, `.prettierrc.json`, `.prettierignore` so lint/format scripts enforce zero warnings and token-only styling conventions (depends on T002; Constitution III/VI; R-14).
- [x] T005 [P] SETUP — Configure Vitest + jsdom + React Testing Library in `vitest.config.ts` and `tests/setup/vitest.setup.ts` with path alias, coverage, and deterministic cleanup (depends on T002; R-13).
- [x] T006 [P] SETUP — Configure Playwright projects in `playwright.config.ts` for mobile 390×844 and desktop 1440×900 with `webServer` on a seeded test database, trace/screenshot on failure, and base URL from environment (depends on T002; plan.md Testing; R-13).
- [x] T007 [P] SETUP — Configure Drizzle Kit and documented environment template in `drizzle.config.ts` and `.env.example` (`DATABASE_PATH`, `RATE_LIMIT_SECRET`; no real secret and no `NEXT_PUBLIC_` secret) (depends on T002; quickstart.md Environment Variables; R-02, R-11).
- [x] T008 SETUP — Add Lighthouse CI configuration and CI workflow skeleton in `lighthouserc.json` and `.github/workflows/ci.yml` covering install, lint, typecheck, unit/integration tests, build, Playwright/E2E, axe/accessibility, Lighthouse budgets, audit, and secret scan (depends on T003, T004, T005, T006, T007; Constitution Performance/Quality Gates; R-15).

**Checkpoint**: Toolchain, scripts, and CI skeleton are ready.

---

## Phase 2: Foundational (Blocking Prerequisites)

**Purpose**: Shared utilities, design tokens, database schema/migrations/seed, repositories, UI primitives, and root shell required by every story.

**TDD note**: Tasks are ordered red → green: each `TEST` line is authored and confirmed failing before the `IMPL` task(s) it guards.

- [x] T009 TEST — Write failing Vitest tests for server-only env validation, `fs_cart_id` cookie read/set/clear flags (HttpOnly, SameSite=Lax, Path=/, 30-day Max-Age, Secure in production, UUID validation), and shared date formatting in `src/lib/env.test.ts`, `src/lib/cookies.test.ts`, `src/lib/format-date.test.ts` (depends on T005; FR-054, FR-064; contracts/routes.md Cart Cookie; R-05, R-11).
- [x] T010 [P] IMPL — Implement validated server environment helper in `src/lib/env.ts` with production-required values, safe development defaults, and fail-closed behavior (depends on T009; R-05, R-11; Constitution V).
- [x] T011 [P] IMPL — Implement `fs_cart_id` cookie helpers in `src/lib/cookies.ts` using Next.js cookies with UUID validation and documented attributes (depends on T009; contracts/routes.md Cart Cookie; R-05).
- [x] T012 [P] IMPL — Implement single store-locale date formatter in `src/lib/format-date.ts` accepting ISO timestamps (depends on T009; FR-048, FR-064; R-07).
- [x] T013 TEST — Write failing unit tests for integer minor-unit money helpers and totals (line total, valid-only subtotal, flat delivery fee only when payable, total, two-decimal currency formatting) in `src/features/pricing/money.test.ts` and `src/features/pricing/totals.test.ts` (depends on T005; FR-034, FR-038, SC-004; R-07).
- [x] T014 [P] IMPL — Implement `src/features/pricing/money.ts` with `formatMoney` using `Intl.NumberFormat` and minor-unit arithmetic helpers (depends on T013; FR-034; R-07).
- [x] T015 [P] IMPL — Implement pure `src/features/pricing/totals.ts` for valid-line filtering, subtotal, delivery fee, and total calculations (depends on T013; FR-034, FR-038, SC-004).
- [x] T016 TEST — Write failing token contract test in `tests/unit/design-tokens.test.ts` asserting the colour, typography, spacing, radius, shadow, motion, layer, container, and breakpoint tokens plus contrast pairings from `contracts/ui-contracts.md` are declared once in `src/app/globals.css` (depends on T005; FR-055, FR-061; Constitution VI).
- [x] T017 IMPL — Implement Tailwind CSS 4 `@theme` tokens, base typography, global focus-visible ring, reduced-motion reset, touch-target utility, and tabular-numeral base styles in `src/app/globals.css` (depends on T016; FR-055, FR-058, FR-061; contracts/ui-contracts.md Design Tokens).

- [x] T018 TEST — Write failing schema constraint tests for storefront tables `store_settings`, `categories`, `collections`, `collection_products` in `tests/integration/schema-storefront.test.ts` (singleton `id = 1`, unique slugs, required/nullable fields, FKs/cascades, indexes) (depends on T017; data-model.md storefront tables; FR-051, FR-064, FR-065).
- [x] T019 [P] TEST — Write failing schema constraint tests for product tables `products`, `product_images`, `product_variants` in `tests/integration/schema-products.test.ts` (price/stock checks, boolean check, unique size+colour, positions, FKs, indexes) (depends on T017; data-model.md product tables; FR-065).
- [x] T020 [P] TEST — Write failing schema constraint tests for cart/order tables `carts`, `cart_lines`, `orders`, `order_items` in `tests/integration/schema-carts-orders.test.ts` (quantity ≥ 1, total arithmetic check, COD/status checks, unique tokens/reference, cascades, no catalogue FK on order items) (depends on T017; data-model.md cart/order tables; FR-044 to FR-048).
- [x] T021 [P] TEST — Write failing schema constraint tests for `rate_limit_counters` in `tests/integration/schema-rate-limit.test.ts` (text primary key, indexed `window_start`, `count >= 0`) (depends on T017; data-model.md rate_limit_counters; R-10).
- [x] T022 IMPL — Define storefront Drizzle tables in `src/db/schema.ts` with indexes, checks, and FK cascades, citing `data-model.md` constrained fields `store_settings.id`, `store_settings.store_name`, `store_settings.currency_code`, `store_settings.currency_locale`, `store_settings.delivery_fee_minor`, `store_settings.hero_eyebrow`, `store_settings.hero_headline`, `store_settings.hero_body`, `store_settings.hero_image_path`, `store_settings.hero_image_alt`, `store_settings.hero_cta_label`, `store_settings.hero_cta_href`, `store_settings.delivery_summary`, `store_settings.returns_summary`, `store_settings.help_delivery`, `store_settings.help_returns`, `store_settings.help_privacy`, `store_settings.help_contact`, `store_settings.updated_at`, `categories.id`, `categories.slug`, `categories.name`, `categories.description`, `categories.display_order`, `categories.created_at`, `categories.updated_at`, `collections.id`, `collections.slug`, `collections.name`, `collections.description`, `collections.preview_image_path`, `collections.preview_image_alt`, `collections.created_at`, `collections.updated_at`, `collection_products.collection_id`, `collection_products.product_id`, `collection_products.position` (depends on T018; FR-051, FR-064, FR-065).
- [x] T023 IMPL — Define product Drizzle tables in `src/db/schema.ts` with checks, unique indexes, and FKs, citing `data-model.md` constrained fields `products.id`, `products.slug`, `products.name`, `products.description`, `products.price_minor`, `products.category_id`, `products.is_featured`, `products.display_order`, `products.created_at`, `products.updated_at`, `product_images.id`, `product_images.product_id`, `product_images.path`, `product_images.alt_text`, `product_images.width`, `product_images.height`, `product_images.position`, `product_variants.id`, `product_variants.product_id`, `product_variants.size`, `product_variants.colour`, `product_variants.stock`, `product_variants.created_at`, `product_variants.updated_at` (depends on T019, T022; FR-065).
- [x] T024 IMPL — Define cart and order Drizzle tables in `src/db/schema.ts` with checks, unique indexes, cascades, and no catalogue FK on order items, citing `data-model.md` constrained fields `carts.id`, `carts.checkout_token`, `carts.created_at`, `carts.last_activity_at`, `carts.updated_at`, `cart_lines.cart_id`, `cart_lines.variant_id`, `cart_lines.quantity`, `cart_lines.created_at`, `cart_lines.updated_at`, `orders.id`, `orders.reference`, `orders.checkout_token`, `orders.source_cart_id`, `orders.status`, `orders.customer_name`, `orders.email`, `orders.phone`, `orders.delivery_address`, `orders.subtotal_minor`, `orders.delivery_fee_minor`, `orders.total_minor`, `orders.payment_method`, `orders.currency_code`, `orders.created_at`, `order_items.id`, `order_items.order_id`, `order_items.position`, `order_items.product_name`, `order_items.size`, `order_items.colour`, `order_items.unit_price_minor`, `order_items.quantity`, `order_items.line_total_minor` (depends on T020, T023; FR-044 to FR-049, SC-005).
- [x] T025 IMPL — Define `rate_limit_counters` in `src/db/schema.ts` with window index, citing `data-model.md` constrained fields `rate_limit_counters.key`, `rate_limit_counters.window_start`, `rate_limit_counters.count` (depends on T021, T024; R-10; Constitution V).
- [x] T026 TEST — Write failing integration test in `tests/integration/db-client.test.ts` for `src/db/client.ts` connection pragmas (`foreign_keys = ON`, `journal_mode = WAL`, `busy_timeout = 5000`, `synchronous = NORMAL`), migration application, and transaction helper behavior (depends on T025; data-model.md Conventions; R-02).
- [x] T027 IMPL — Generate the initial Drizzle SQL migration and metadata for all 12 tables under `drizzle/` via `drizzle.config.ts` (depends on T026; data-model.md; R-02; generated-migration TDD exception covered by T026).
- [x] T028 IMPL — Implement `src/db/client.ts` with better-sqlite3 connection, enforced pragmas, migration runner, and `BEGIN IMMEDIATE` transaction helper (depends on T026, T027; R-02).
- [x] T029 TEST-INFRA — Implement isolated per-test temporary SQLite migrate/seed/cleanup helper in `tests/setup/test-db.ts` (depends on T028; test infrastructure TDD exception; R-13).
- [x] T030 TEST — Write failing seed and asset contract tests in `tests/integration/seed.test.ts` for idempotent upsert, settings/fee/COD consistency, ≥ 3 active categories, ≥ 2 collections, ≥ 12 products (16 seeded), featured limit ≤ 8 with a mix, deterministic collection order, edge fixtures (`heritage-knit-scarf`, `everyday-leather-belt`, `tailored-linen-shirt`, equal-price tees, long-name product), local image paths/dimensions/alts, and multi-collection membership (depends on T029; FR-063, SC-011; data-model.md Seed Data Requirements).
- [x] T031 [P] ASSET — Create local free-licence WebP imagery for hero, collections, and products (including gallery images for `tailored-linen-shirt`) under `public/images/hero/`, `public/images/collections/`, `public/images/products/`, self-hosted WOFF2 fonts and OFL licence files in `src/fonts/`, and source/licence metadata in `public/images/asset-manifest.json` (depends on T030; FR-063; R-12; static-asset TDD exception).
- [x] T032 [P] IMPL — Implement idempotent seeded upserts in `src/db/seed.ts` for settings, 4 categories, 3 collections with distinct creation order, 16 products with images/variants/memberships, and all edge fixtures, citing `data-model.md` constrained fields `store_settings.currency_code`, `store_settings.delivery_fee_minor`, `store_settings.hero_cta_href`, `products.slug`, `products.price_minor`, `product_variants.size`, `product_variants.colour`, `product_variants.stock`, `collections.created_at`, `collection_products.position` (depends on T030; FR-063, SC-011; data-model.md Seed Data Requirements).
- [x] T033 [P] TEST-INFRA — Implement deterministic fixture factories for products, images, variants, carts, cart lines, and orders in `tests/factories/catalogue.ts`, `tests/factories/cart.ts`, and `tests/factories/order.ts` (depends on T029; test infrastructure TDD exception; R-13).
- [x] T034 TEST — Write failing integration tests for store settings reads (`getStoreSettings`, singleton, internal CTA/image path guard) in `tests/integration/settings-repository.test.ts` (depends on T032, T033; FR-051, FR-064).
- [x] T035 IMPL — Implement typed settings repository in `src/db/repositories/settings.ts` with internal-path validation (depends on T034; FR-051, FR-064; R-07).
- [x] T036 TEST — Write failing integration tests in `tests/integration/catalogue-repository.test.ts` for active-only categories, collection latest ordering/limit, featured limit ≤ 8, product summary reads with main image/availability, recommended ordering, full detail by slug, and missing slug (depends on T032, T033; FR-008 to FR-011, FR-017, FR-022, FR-063).
- [x] T037 IMPL — Implement parameterized Drizzle catalogue repository in `src/db/repositories/catalogue.ts` for categories, collections, featured/summary lists, and product details with images/variants (depends on T036; FR-008 to FR-011, FR-017, FR-022, FR-063; R-06).
- [x] T038 TEST — Write failing integration tests in `tests/integration/cart-read.test.ts` for cookie-bound cart read helpers and header item count (missing/invalid cookie or cart → 0; sum all stored quantities including invalid lines; live price/stock projection) (depends on T032, T033; FR-033, FR-034, FR-038, FR-057).
- [x] T039 IMPL — Implement read helpers `getCartById`, `getCartLinesForDisplay`, and `getHeaderCartCount` in `src/db/repositories/carts.ts`, citing `data-model.md` constrained fields `carts.id`, `carts.checkout_token`, `carts.last_activity_at`, `cart_lines.cart_id`, `cart_lines.variant_id`, `cart_lines.quantity` (depends on T038; FR-033, FR-034, FR-038, FR-057).

- [x] T040 TEST — Write failing component tests for `Button`, `ButtonLink`, and `Icon` in `tests/components/buttons-icons.test.tsx` covering variants, sizes, default `type="button"`, 44 px minimum targets, pending text/spinner/`aria-busy`, disabled state, shared `buttonStyles`, focus styling, and decorative icon attributes (depends on T005, T017; FR-053, FR-054, FR-058, FR-059; UI primitives contract).
- [x] T041 IMPL — Implement `src/components/ui/buttonStyles.ts`, `src/components/ui/Button.tsx`, and `src/components/ui/ButtonLink.tsx` with all variants/sizes, pending and disabled semantics, and token-only styling (depends on T040; FR-053, FR-054, FR-058, FR-061).
- [x] T042 [P] IMPL — Implement `src/components/ui/Icon.tsx` inline SVG icon set with `aria-hidden="true"` and `focusable="false"` defaults (depends on T040; FR-055; UI primitives contract).
- [x] T043 TEST — Write failing component tests for `Price` and `StatusBadge` in `tests/components/price-status.test.tsx` covering two-decimal currency via the single formatter, tabular numerals, and text-plus-icon status tones/out-of-stock/limited-stock/no-longer-available states (depends on T015, T017; FR-034, FR-055, SC-004; UI primitives contract).
- [x] T044 IMPL — Implement `src/components/ui/Price.tsx` and `src/components/ui/StatusBadge.tsx` with required tones, icon plus text, and token-only styling (depends on T042, T043; FR-034, FR-055, SC-004).
- [x] T045 TEST — Write failing component tests for `Alert` and `EmptyState` in `tests/components/alert-empty.test.tsx` covering error/status roles, tones, action slots, decorative icons, heading levels, and empty-state content (depends on T041, T042, T017; FR-006, FR-037, FR-043, FR-047; UI primitives contract).
- [x] T046 IMPL — Implement `src/components/ui/Alert.tsx` and `src/components/ui/EmptyState.tsx` with tone/role mapping, token-only styling, and configurable heading levels (depends on T045; FR-006, FR-037, FR-043, FR-047, FR-061).
- [x] T047 TEST — Write failing component tests for `FormField`, `TextInput`, `Textarea`, and `Select` in `tests/components/form-controls.test.tsx` covering label association, hint/error IDs and `aria-describedby`/`aria-invalid`, required-field convention, 16 px base input text, 44 px targets, and disabled/error states (depends on T017; FR-042, FR-043, FR-053, FR-055; UI primitives contract).
- [x] T048 IMPL — Implement `src/components/ui/FormField.tsx` with label, optional hint, inline error, stable IDs, and required-field text (depends on T047; FR-042, FR-043; UI primitives contract).
- [x] T049 [P] IMPL — Implement native styled controls `src/components/ui/TextInput.tsx`, `src/components/ui/Textarea.tsx`, and `src/components/ui/Select.tsx` with token-only focus/error/disabled states (depends on T047; FR-042, FR-043, FR-053, FR-061).
- [x] T050 TEST — Write failing tests for `Announcer`/`useAnnouncer` in `tests/components/announcer.test.tsx` covering the always-mounted polite live region, repeated-message re-announcement, and cleanup (depends on T005, T017; FR-058, SC-007; UI contract Announcer).
- [x] T051 IMPL — Implement `src/components/ui/Announcer.tsx` with `AnnouncerProvider`/`useAnnouncer` and deterministic repeated-message announcements (depends on T050; FR-058, SC-007).
- [x] T052 TEST — Write failing component tests for `SearchForm` and `CartLink` in `tests/components/search-cartlink.test.tsx` covering labelled GET search to `/catalogue` with preserved hidden params, `enterKeyHint`, cart accessible names/pluralisation, visible count, and focus/target states (depends on T041, T042, T049; FR-006, FR-014, FR-033, FR-053, FR-057; UI contract layout).
- [x] T053 [P] IMPL — Implement `src/components/layout/SearchForm.tsx` as a token-styled GET form to `/catalogue` carrying preserved parameters (depends on T052; FR-014, FR-053).
- [x] T054 [P] IMPL — Implement `src/components/layout/CartLink.tsx` linking to `/cart` with icon, count pill, unit-aware accessible name, and 44 px target (depends on T052; FR-006, FR-033, FR-053, FR-057).
- [x] T055 TEST — Write failing component tests for `SkipLink`, `PageContainer`, `Breadcrumbs`, `CategoryNavList`, and `MobileNav` in `tests/components/layout-primitives.test.tsx` covering skip target, breadcrumb current-page semantics, ordered active categories, disclosure open/close/Escape/focus return, hidden closed links, and touch targets (depends on T041, T042, T017; FR-006, FR-007, FR-053 to FR-055, SC-007).
- [x] T056 [P] IMPL — Implement `src/components/layout/SkipLink.tsx`, `PageContainer.tsx`, `Breadcrumbs.tsx`, and `CategoryNavList.tsx` with accessible semantics and token-only layout (depends on T055; FR-006, FR-007, FR-054, FR-055, FR-061).
- [x] T057 [P] IMPL — Implement `src/components/layout/MobileNav.tsx` disclosure below `lg` with `aria-expanded`/`aria-controls`, Escape close and focus return, and hidden links when closed (depends on T055, T041, T042; FR-007, FR-053 to FR-055, SC-007).
- [x] T058 TEST — Write failing component tests for `SiteHeader` and `SiteFooter` in `tests/components/site-chrome.test.tsx` covering brand link, desktop category navigation, search, cart count, mobile nav, footer Help & Policies/Home/Catalogue links, COD note, landmarks, and 44 px targets (depends on T046, T051, T053, T054, T057; FR-006, FR-007, FR-050, FR-053, FR-055, SC-007).
- [x] T059 IMPL — Implement `src/components/layout/SiteHeader.tsx` as a server component receiving active categories and header cart count (depends on T053, T054, T057, T058; FR-006, FR-007, FR-057, FR-061).
- [x] T060 [P] IMPL — Implement `src/components/layout/SiteFooter.tsx` with store name/tagline, `/help`, `/`, and `/catalogue` links, and the Cash on Delivery note (depends on T058, T041; FR-006, FR-050, FR-053, FR-055).
- [x] T061 TEST — Write failing render tests for the root shell and global states in `tests/integration/shell.test.tsx` covering skip link first, Announcer provider, header cart count, `main#main`, footer, metadata, friendly 404, and an error boundary with retry/catalogue links and no stack traces (depends on T056, T059, T060, T051; FR-006, FR-050, FR-055, FR-060, SC-007).
- [x] T062 IMPL — Implement `src/app/layout.tsx` with local DM Serif Display and Inter fonts from `src/fonts/`, composing SkipLink, Announcer provider, SiteHeader with cookie cart count, `<main id="main" tabIndex={-1}>`, SiteFooter, metadata template, and `lang="en"` (depends on T061, T011, T035, T037, T051, T056, T059, T060; FR-006, FR-050, FR-055, FR-057; R-12).
- [x] T063 [P] IMPL — Implement `src/app/not-found.tsx` and `src/app/error.tsx` (client boundary) with plain-language messages, retry action, links to `/` and `/catalogue`, and no leaked internals (depends on T061, T041, T046; FR-006, FR-020, FR-060; contracts/routes.md Global Not-Found and Error States).

**Checkpoint**: Foundation ready — all user stories can begin in dependency order.

---

## Phase 3: User Story 1 - Browse and find products in the catalogue (Priority: P1) 🎯 MVP

**Goal**: Shoppers can browse a responsive product grid and combine category/collection filters, literal name search, and price sorts with visible active criteria and clear no-results/out-of-stock states.

**Independent Test**: Open `/catalogue` with seeded products, apply a category filter, a case-insensitive name search, and both price sorts, and confirm cards, result counts, ordering, chips, and no-results behavior match the criteria at 320 px and desktop widths.

### Tests for User Story 1 (write first and confirm failing) ⚠️

- [x] T064 [P] [US1] TEST — Write failing pure-domain tests in `src/features/catalogue/filter.test.ts` for `q` trimming and literal case-insensitive substring matching on product names, category/collection filters, sort-key validation with `recommended` fallback, combined criteria, price sorts with equal-price name A–Z tie-break, chip-removal URLs preserving other parameters, and result metadata (depends on T005, T015, T033; FR-012 to FR-021, SC-001, SC-004).
- [x] T065 [P] [US1] TEST — Write failing component tests in `tests/components/catalogue.test.tsx` for `ProductCard` (4:5 image, alt, fallback, heading levels, price, category, Out of Stock badge, whole-card link, long-name wrapping), `ProductGrid` responsive columns, `CatalogueControls` labelled GET form with preserved params and pending debounce/Apply fallback, and `ActiveFilterChips` remove/Clear All links (depends on T041, T044, T046, T048, T049, T017, T033; FR-012 to FR-021, FR-053 to FR-058, SC-006, SC-007).
- [x] T066 [P] [US1] TEST — Write failing Playwright scenarios in `tests/e2e/catalogue.spec.ts` for mobile and desktop: default grid/count, category filter, case-insensitive search, both price sorts including equal-price tie, combined criteria, active chips removal, no-results clear action, Out of Stock badge, URL-reflected state, keyboard operation, and 320 px no horizontal scrolling (depends on T032, T063; FR-012 to FR-021, SC-001, SC-006, SC-007).

### Implementation for User Story 1

- [x] T067 [P] [US1] IMPL — Implement `src/features/catalogue/filter.ts` pure query parsing, literal case-insensitive trimmed-name search, category/collection filtering, `recommended`/`price-asc`/`price-desc` sorting with name A–Z tie-break, chip URLs, and result-count helpers (depends on T064; FR-012 to FR-021; R-06).
- [x] T068 [P] [US1] IMPL — Implement `src/components/catalogue/ProductCard.tsx` and `src/components/catalogue/ProductGrid.tsx` as server components with fixed 4:5 image/fallback, configurable heading levels, StatusBadge, and 1/2/3/4-column token grid (depends on T065, T041, T044; FR-013, FR-017, FR-019, FR-020, FR-052, FR-061, SC-006).
- [x] T069 [US1] IMPL — Implement `src/components/catalogue/CatalogueControls.tsx` and `src/components/catalogue/ActiveFilterChips.tsx` as labelled GET controls with debounced auto-submit, visible pending live status, preserved parameters, Apply fallback, removable chips, and Clear All (depends on T065, T067, T048, T049, T041; FR-014 to FR-017, FR-021, FR-058, FR-060).
- [x] T070 [P] [US1] TEST — Write failing page integration tests in `tests/integration/catalogue-page.test.tsx` against the seeded test database for default, category, search, sort, combined, invalid-parameter fallback, active chips, live result count, no-results EmptyState, out-of-stock marking, metadata, and one `h1` (depends on T032, T033, T064; FR-012 to FR-021, FR-058, SC-004, SC-006).
- [x] T071 [US1] IMPL — Implement `src/app/catalogue/page.tsx` composing repository reads and pure filtering, CatalogueControls, ActiveFilterChips, live result count, ProductGrid, no-results EmptyState with clear action, metadata, and a single `h1` (depends on T066, T067, T068, T069, T070, T035, T037; FR-012 to FR-021, SC-001, SC-004, SC-006, SC-007).

**Checkpoint**: User Story 1 is independently functional and testable — MVP candidate.

---

## Phase 4: User Story 2 - Discover promotions and collections on the homepage (Priority: P2)

**Goal**: Shoppers see a promotional hero, category links, up to eight featured products, and the three latest collections, each leading into the relevant catalogue view or product page; empty sections are hidden.

**Independent Test**: Open `/` with seeded data and confirm the hero, category navigation, "Featured Products", and "Latest Collections" render and each link opens the expected catalogue/product view; repeat with no featured products or collections and confirm only the empty section is hidden.

### Tests for User Story 2 (write first and confirm failing) ⚠️

- [x] T072 [P] [US2] TEST — Write failing component and page-composition tests in `tests/components/home.test.tsx` and `tests/integration/home-page.test.tsx` for `Hero` (optional eyebrow, `h1`, body, priority image/alt, internal CTA), `CategoryCards`, up to 8 featured ProductCards, newest-first 3 collections, hidden empty sections, heading order, and metadata (depends on T032, T033, T037, T041, T044, T046; FR-005, FR-007 to FR-011, FR-052, FR-055, SC-006).
- [x] T073 [P] [US2] TEST — Write failing Playwright scenarios in `tests/e2e/home.spec.ts` for hero CTA → `/catalogue`, featured card → product details, collection card → `/catalogue?collection=<slug>`, category card → `/catalogue?category=<slug>`, mobile collapsed category navigation with keyboard/touch, and no horizontal scroll at 390 px and 320 px (depends on T032, T063; FR-005, FR-007 to FR-011, FR-053, SC-001, SC-006, SC-007).

### Implementation for User Story 2

- [x] T074 [P] [US2] IMPL — Implement `src/components/home/Hero.tsx` using settings fields, priority fixed-aspect `next/image`, internal-only CTA link via ButtonLink, and responsive stacked/two-column token layout (depends on T072, T041, T035; FR-005, FR-009, FR-052, FR-061, SC-006).
- [x] T075 [P] [US2] IMPL — Implement `src/components/home/CategoryCards.tsx` linking active categories to `/catalogue?category=<slug>` with a token grid, accessible names, and 44 px targets (depends on T072, T041, T037; FR-007, FR-008, FR-053, FR-061).
- [x] T076 [US2] IMPL — Implement `src/app/page.tsx` reading settings/categories/featured/latest collections and composing Hero, CategoryCards, "Featured Products" (≤ 8, hidden when empty), and "Latest Collections" (newest 3, hidden when empty) with logical headings and metadata (depends on T072, T073, T074, T075, T035, T037; FR-005, FR-007 to FR-011, FR-055, SC-006).

**Checkpoint**: User Stories 1 and 2 work independently and together.

---

## Phase 5: User Story 3 - View product details and choose a size and colour (Priority: P3)

**Goal**: Shoppers inspect product images/details, see automatically selected single options or choose required size/colour, understand unavailable combinations, add one available unit to the cart, and receive clear success/error/stock feedback.

**Independent Test**: Open a seeded product from `/catalogue`, use the gallery, confirm single-option auto-selection and multi-option requirements, add an available variant, and verify the header count increases, success message links to `/cart`, and out-of-stock/not-found states behave per contract.

### Tests for User Story 3 (write first and confirm failing) ⚠️

- [ ] T077 [P] [US3] TEST — Write failing unit tests in `src/features/cart/schema.test.ts` and `src/features/cart/domain.test.ts` for `addToCart` input parsing/trimming/unknown-field stripping, required size/colour messages, offered-option validation, absent or zero-stock variant rejection, merge-by-variant, insert quantity 1, stock-cap/limit behavior, and returned cart totals (depends on T005, T015, T033; FR-023 to FR-028, FR-033, FR-035, SC-004; contracts/server-actions.md).
- [ ] T078 [P] [US3] TEST — Write failing integration tests for `addToCart` in `tests/integration/cart-actions.test.ts` against temporary SQLite: first add creates cart/checkout token/30-day UUID cookie and quantity-1 line, repeat merges, different option creates separate line, stock limit makes no change, invalid/absent/out-of-stock makes no cart/cookie/line writes, concurrent add uniqueness, live totals, cookie refresh, and layout/cart revalidation (depends on T039, T033, T011; FR-023 to FR-028, FR-033, FR-035, FR-057, SC-004, SC-010).
- [ ] T079 [P] [US3] TEST — Write failing component tests in `tests/components/product.test.tsx` for `ProductGallery`, `VariantSelector`, and `ProductPurchasePanel`: main/thumbnail switching, `aria-pressed`, keyboard/focus, single-image no thumbnails, image fallback, single-option auto-selection, required multi-option choice, unavailable combinations marked in text and disabled, status text, missing-selection focus/announcement, pending Add to Cart, success alert with View Cart link, stock/error alerts, and all-out-of-stock disabled action (depends on T041, T044, T046, T048, T049, T051, T017; FR-022 to FR-029, FR-053 to FR-058, SC-007; contracts/ui-contracts.md).
- [ ] T080 [P] [US3] TEST — Write failing Playwright scenarios in `tests/e2e/product.spec.ts`: open from catalogue, gallery switching with keyboard, single-option belt auto-select, missing multi-selection message with unchanged cart, unavailable combination disabled, successful add increments header count and shows View Cart, repeat add merges/caps with stock-limit message, all-out-of-stock scarf action disabled, and unknown slug shows plain-language not-found with catalogue link (depends on T032, T063; FR-020, FR-022 to FR-029, SC-004, SC-007, SC-010).

### Implementation for User Story 3

- [ ] T081 [US3] IMPL — Implement `addToCart` Zod schema in `src/features/cart/schema.ts` and pure selection/acceptance/merge/stock-cap helpers in `src/features/cart/domain.ts` (depends on T077; FR-023 to FR-028, FR-033, FR-035; contracts/server-actions.md).
- [ ] T082 [US3] IMPL — Extend `src/db/repositories/carts.ts` with transactional create-cart/merge-line helpers, implement the add flow in `src/features/cart/service.ts`, and export the `addToCart` Server Action in `src/features/cart/actions.ts` with cookie issue/refresh, action-boundary error mapping, and `revalidatePath('/', 'layout')` plus `/cart` (depends on T078, T081, T011, T037, T039; FR-023 to FR-028, FR-033, FR-035, FR-057; R-05, R-06).
- [ ] T083 [P] [US3] TEST — Write failing integration/page tests in `tests/integration/product-page.test.tsx` against the seeded database for the in-stock multi-image product, single-option belt auto-selection, all-out-of-stock scarf disabled state, unknown slug invoking `notFound()`, price/description/delivery/returns summaries, metadata, and one `h1` (depends on T032, T033, T035, T037; FR-020, FR-022 to FR-029, FR-051, SC-004, SC-007).
- [ ] T084 [P] [US3] IMPL — Implement `src/components/product/ProductGallery.tsx` client gallery with priority main image, thumbnail buttons, polite image-change announcement, keyboard/focus handling, and image fallback (depends on T079; FR-022, FR-053 to FR-055, FR-058, FR-059, SC-006, SC-007).
- [ ] T085 [US3] IMPL — Implement `src/components/product/VariantSelector.tsx` and `src/components/product/ProductPurchasePanel.tsx` client form bound to `addToCart` with size/colour fieldsets and radios, single-option auto-select, unavailable options marked/disabled, client missing-selection focus/announcement mirroring server validation, pending state, success/error alerts, and View Cart link (depends on T079, T081, T082, T041, T046, T051; FR-023 to FR-029, FR-053 to FR-058, SC-004, SC-007).
- [ ] T086 [US3] IMPL — Implement `src/app/products/[slug]/page.tsx` and `src/app/products/[slug]/not-found.tsx` composing product detail reads, ProductGallery, product name/description/category/price, VariantSelector/ProductPurchasePanel, delivery and returns summaries, unavailable states, metadata, and one `h1` (depends on T083, T084, T085, T035, T037, T046; FR-020, FR-022 to FR-029, FR-051, FR-055, SC-004, SC-006, SC-007).

**Checkpoint**: User Story 3 is independently functional and the cart can be populated from product details.

---

## Phase 6: User Story 4 - Manage the shopping cart (Priority: P4)

**Goal**: Shoppers review line details, increase/decrease quantities within stock, remove lines separately, see subtotal/delivery/total and header count update, and encounter clear empty-cart and invalid-line states that block checkout.

**Independent Test**: Add multiple variants, open `/cart`, change quantities, trigger the stock limit, remove one line and then the last line, refresh and navigate between pages, and verify line data, totals, header count, persistence, empty state, and invalid-line flags/checkout blocking.

### Tests for User Story 4 (write first and confirm failing) ⚠️

- [ ] T087 [P] [US4] TEST — Write failing unit tests in `tests/unit/cart-mutations.test.ts` for `delta` ±1 parsing/validation, stock caps, out-of-stock/no-op cases, refusal to decrement below 1, invalid-line detection (missing variant/product, `stock = 0`, quantity above stock), payable totals excluding invalid lines, header count including all stored lines, and line totals recomputed from live prices (depends on T015, T081; FR-030 to FR-035, FR-038, SC-004, SC-010).
- [ ] T088 [P] [US4] TEST — Write failing integration tests extending `tests/integration/cart-actions.test.ts` for `changeCartLineQuantity` and `removeCartLine`: caller cookie ownership, missing cart/cookie clear, line not found, decrease at 1 rejected server-side, quantity/stock limits, concurrent updates, remove line and remove last line (cart deleted + cookie cleared), idempotent double remove, no writes on errors, live totals, and layout/cart revalidation (depends on T082, T039, T011, T033; FR-030 to FR-035, FR-038, FR-039, SC-004, SC-010).
- [ ] T089 [P] [US4] TEST — Write failing tests in `tests/components/cart.test.tsx` and `tests/integration/cart-page.test.tsx` for `QuantityControl` (decrease disabled at 1, increase enabled at cap returning stock-limit, aria labels, pending/`aria-busy`), `CartLineItem` (fields, Remove, invalid-line badges), `CartSummary` (summary rows, blocked checkout explanation), empty and invalid cart page states, and post-removal focus management (depends on T005, T041, T044, T046, T048, T051, T032, T033, T035, T037; FR-030 to FR-039, FR-053 to FR-058, SC-004, SC-007, SC-010).
- [ ] T090 [P] [US4] TEST — Write failing Playwright scenarios in `tests/e2e/cart.spec.ts`: multiple variant lines, displayed line fields, quantity increase/decrease updating line total/totals/header count, decrease disabled at 1, stock-limit message at cap, remove a line and remove the last line to empty state with header count 0, persistence across navigation/refresh, direct empty-cart state, invalid/stock-drop line flagged and excluded with checkout blocked, keyboard/focus, and announcements (depends on T032, T063, T086; FR-030 to FR-039, FR-053 to FR-058, SC-004, SC-006, SC-007, SC-010).

### Implementation for User Story 4

- [ ] T091 [US4] IMPL — Extend `src/features/cart/schema.ts` with `changeCartLineQuantity` and `removeCartLine` schemas and extend `src/features/cart/domain.ts` with quantity/removal rules, invalidity flags, payable totals, and header count (depends on T087, T081; FR-030 to FR-035, FR-038, FR-039; contracts/server-actions.md).
- [ ] T092 [US4] IMPL — Extend `src/db/repositories/carts.ts` with transactional quantity update/delete, stock-consistent guarded mutations, delete-empty-cart cascade, invalid-line projections, and cookie-scoped lookups (depends on T088, T091, T039; FR-030 to FR-035, FR-038, FR-039, SC-010; R-06).
- [ ] T093 [US4] IMPL — Extend `src/features/cart/service.ts` and `src/features/cart/actions.ts` with `changeCartLineQuantity` and `removeCartLine` Server Actions: validate input, resolve caller cart only from cookie, return plain-language errors/no-ops, clear the cookie when empty, revalidate layout and `/cart`, and never leak internals (depends on T088, T092, T091, T082, T011; FR-030 to FR-039, FR-057; R-05, R-06; SC-004, SC-010).
- [ ] T094 [US4] IMPL — Implement `src/components/cart/QuantityControl.tsx`, `src/components/cart/CartLineItem.tsx`, and `src/components/cart/CartSummary.tsx` with pending disabled controls, accessible labels/`aria-busy`, stock-limit announcements, invalid badges, summary rows, and blocked-checkout explanation (depends on T089, T093, T041, T044, T046, T051; FR-030 to FR-039, FR-053 to FR-058, FR-060, SC-004, SC-007).
- [ ] T095 [US4] IMPL — Implement `src/app/cart/page.tsx` reading the cookie-bound cart, rechecking live validity, composing CartLineItems and CartSummary, rendering the empty-cart state with Browse Products and blocked-checkout explanation, handling post-removal focus/announcements, and metadata (depends on T089, T090, T093, T094, T035, T037, T046; FR-030 to FR-039, FR-055, FR-057, FR-058, SC-004, SC-006, SC-007, SC-010).

**Checkpoint**: User Stories 3 and 4 work independently as a complete cart experience.

---

## Phase 7: User Story 5 - Place an order with Cash on Delivery (Priority: P5)

**Goal**: Shoppers with a valid cart enter and submit contact/delivery details on a checkout page that offers Cash on Delivery only, get accessible validation and stock-conflict feedback, and receive a durable immutable confirmation page; retries and concurrent submissions create exactly one order.

**Independent Test**: With valid cart lines, complete `/checkout`, land on `/order-confirmation/<reference>`, verify all snapshot details and COD wording, confirm the cart is empty and header count is 0, then refresh/repeat submission and verify one order and one stock decrement per line; also exercise invalid input and stale/insufficient-stock states.

### Tests for User Story 5 (write first and confirm failing) ⚠️

- [ ] T096 [P] [US5] TEST — Write failing unit tests in `src/features/checkout/order-reference.test.ts` for `FS-` plus 10 Crockford Base32 characters from 8 random bytes, excluded alphabet letters, collision retry hook, uppercase normalization, and `^FS-[0-9A-HJKMNP-TV-Z]{10}$` validation (depends on T005; data-model.md `orders.reference`; R-09; FR-045).
- [ ] T097 [P] [US5] TEST — Write failing unit tests in `src/features/checkout/schema.test.ts` for every checkout field rule and exact plain-language message (trim/empty, name 1–100, email shape/≤ 254, phone punctuation/7–15 digits, address 1–500, UUID token), all invalid fields reported in one pass, unknown/payment fields stripped, and preserved values excluding the token (depends on T005; data-model.md `orders.customer_name`, `orders.email`, `orders.phone`, `orders.delivery_address`, `orders.checkout_token`; FR-041 to FR-043, FR-045, SC-009).
- [ ] T098 [P] [US5] TEST — Write failing rate-limit tests in `src/features/rate-limit/rate-limit.test.ts` and `tests/integration/rate-limit.test.ts` for HMAC-SHA-256 IP keying (`checkout:ip:<digest>`), `checkout:global`, 10/IP and 100/global per 600000 ms fixed window, rollover, transactional atomicity, friendly denial with no order/stock writes, expired-row cleanup, fail-closed missing production secret, and no raw IP persisted or logged (depends on T029, T025, T033; data-model.md `rate_limit_counters.key`, `rate_limit_counters.window_start`, `rate_limit_counters.count`; R-10; Constitution V; FR-044, SC-010).
- [ ] T099 [P] [US5] TEST — Write failing integration tests in `tests/integration/place-order.test.ts` for the transactional core: invalid token shape, idempotent replay with no extra rate-limit/stock effect, rate-limit denial, every validation branch, missing/empty cart and mismatched token, all invalid lines collected, guarded decrement conflict and rollback, concurrent same-token submissions yielding one order and one stock decrement set, server-derived totals/COD/Placed/currency, order plus immutable item snapshots, cart deletion, redirect reference, no partial writes, and no PII logs (depends on T032, T033, T039, T011; FR-040 to FR-049, SC-005, SC-009, SC-010; contracts/server-actions.md).
- [ ] T100 [P] [US5] TEST — Write failing component tests in `tests/components/checkout.test.tsx` for `ErrorSummary` (role alert, heading, linked messages), `CheckoutForm` (client mirror validation, server field errors, preserved values, summary focus then first invalid field, order-level affected-items alert with `/cart` link, pending state, COD-only section, no card fields), `OrderSummary` (itemized lines/totals/COD), and `OrderConfirmation` (reference, COD statement, customer/address/items/totals snapshots, links) (depends on T005, T017, T041, T044, T046, T048, T049, T051; FR-040 to FR-049, FR-053 to FR-058, SC-005, SC-007, SC-009, SC-010).
- [ ] T101 [P] [US5] TEST — Write failing Playwright scenarios in `tests/e2e/checkout.spec.ts` at mobile and desktop: valid cart → checkout itemized summary and COD-only/no card or bank fields, empty/invalid cart gate back to `/cart`, invalid fields showing summary/focus/preserved values and creating no order, successful Place Order → confirmation snapshots + emptied cart/header 0, repeated click/refresh/back-submit resolving to the same one order/reference, order-level unavailable/stock message preserving cart and details, keyboard journey, and `noindex` metadata (depends on T032, T063, T086, T095; FR-040 to FR-049, FR-053 to FR-058, SC-005, SC-006, SC-007, SC-009, SC-010).

### Implementation for User Story 5

- [ ] T102 [P] [US5] IMPL — Implement `src/features/checkout/order-reference.ts` generating `FS-` plus 10 Crockford Base32 characters from `crypto.randomBytes(8)`, with uppercase normalization, fixed-pattern validation, and collision retry callback (depends on T096; data-model.md `orders.reference`; R-09; FR-045).
- [ ] T103 [P] [US5] IMPL — Implement `src/features/checkout/schema.ts` Zod 4 form schema and field-error mapper with trimming, data-model.md constraints, exact plain-language messages, and no payment fields (depends on T097; data-model.md `orders.customer_name`, `orders.email`, `orders.phone`, `orders.delivery_address`; FR-041 to FR-043, FR-045, SC-009).
- [ ] T104 [P] [US5] IMPL — Implement `src/db/repositories/rate-limit.ts` and `src/features/rate-limit/rate-limit.ts` with HMAC IP keying, transactional fixed-window consumption for per-IP and global keys, rollover, opportunistic cleanup, fail-closed production secret, and plain-language deny result (depends on T098, T025, T010; data-model.md `rate_limit_counters.key`, `rate_limit_counters.window_start`, `rate_limit_counters.count`; R-10; Constitution V; FR-044, SC-010).
- [ ] T105 [P] [US5] IMPL — Implement `src/db/repositories/orders.ts` with parameterized queries to find by checkout token/reference, insert orders, insert order-item snapshots, guarded `UPDATE product_variants SET stock = stock - ? ... WHERE id = ? AND stock >= ?`, and row-count checks, citing `data-model.md` constrained fields `orders.id`, `orders.reference`, `orders.checkout_token`, `orders.source_cart_id`, `orders.status`, `orders.customer_name`, `orders.email`, `orders.phone`, `orders.delivery_address`, `orders.subtotal_minor`, `orders.delivery_fee_minor`, `orders.total_minor`, `orders.payment_method`, `orders.currency_code`, `orders.created_at`, `order_items.id`, `order_items.order_id`, `order_items.position`, `order_items.product_name`, `order_items.size`, `order_items.colour`, `order_items.unit_price_minor`, `order_items.quantity`, `order_items.line_total_minor` (depends on T099, T025; FR-044 to FR-049, SC-005, SC-010).
- [ ] T106 [US5] IMPL — Implement `src/features/checkout/place-order.ts` transactional core: token shape, replay check, rate limit, validation, cart/token check, all-line validity, guarded decrements, server totals, reference generation, order and snapshot inserts, cart deletion, unique-token idempotent fallback, and rollback-safe result objects (depends on T099, T102, T103, T104, T105, T039, T093, T015; FR-040 to FR-049, SC-005, SC-009, SC-010; R-09, R-10).
- [ ] T107 [US5] IMPL — Implement `src/features/checkout/actions.ts` exporting `placeOrder`: extract only the five form fields and client IP (forwarded header derivation), call the core, preserve redirect exceptions, expire `fs_cart_id` on success/replay, revalidate root layout, and redirect (HTTP 303) to `/order-confirmation/<reference>` (depends on T099, T106, T011; FR-040 to FR-049, SC-005, SC-010; R-05, R-10).

- [ ] T108 [US5] IMPL — Implement `src/components/ui/ErrorSummary.tsx` and `src/components/checkout/CheckoutForm.tsx` (client) with shared-schema feedback, linked field errors, focus management to summary then first invalid field, preserved values, order-level affected-items alert with `/cart` link, pending/`aria-busy` state, and COD-only payment section (depends on T100, T103, T107, T041, T048, T049, T051; FR-040 to FR-043, FR-045, FR-047, FR-053 to FR-058, SC-009, SC-010).
- [ ] T109 [P] [US5] IMPL — Implement `src/components/checkout/OrderSummary.tsx` as a server component rendering itemized lines (name, size, colour, quantity, unit price, line total), subtotal, delivery, total, and "Payment method: Cash on Delivery" (depends on T100, T044; FR-040, FR-044, SC-005).
- [ ] T110 [P] [US5] IMPL — Implement `src/components/checkout/OrderConfirmation.tsx` as a server component rendering reference, COD statement, placed summary, immutable item/customer/address/totals snapshots, placement date via the shared formatter, and navigation links (depends on T100, T044, T012; FR-048, FR-049, SC-005, SC-011).
- [ ] T111 [P] [US5] IMPL — Implement `src/app/checkout/page.tsx` gating missing/empty/invalid carts back to `/cart` with plain-language explanation, otherwise rendering CheckoutForm with hidden checkout token, OrderSummary, COD-only payment notice, `noindex` metadata, and one `h1` (depends on T101, T100, T107, T108, T109, T035, T037, T093; FR-040 to FR-045, FR-047, SC-005, SC-009, SC-010; contracts/routes.md).
- [ ] T112 [P] [US5] IMPL — Implement `src/app/order-confirmation/[reference]/page.tsx` and `src/app/order-confirmation/[reference]/not-found.tsx`: normalize/validate the reference, load order and item snapshots without requiring a cart cookie, render OrderConfirmation, show friendly order-not-found, set `noindex` metadata and one `h1` (depends on T101, T110, T105, T102; FR-045, FR-048, FR-049, SC-005, SC-011; contracts/routes.md).

**Checkpoint**: All user stories through US5 are functional; a guest can complete a COD order and revisit its immutable confirmation.

---

## Phase 8: User Story 6 - Understand delivery, returns, privacy, and contact information (Priority: P6)

**Goal**: The global footer exposes Help & Policies on every page, and `/help` renders clearly titled, plain-language Delivery, Returns, Privacy, and Contact sections from editable store settings with working return-to-shop links.

**Independent Test**: From any storefront page follow the footer "Help & Policies" link to `/help`, confirm the four sections, fee/COD consistency, navigation links, heading structure, and 320 px layout.

### Tests for User Story 6 (write first and confirm failing) ⚠️

- [ ] T113 [P] [US6] TEST — Write failing integration tests in `tests/integration/help-page.test.tsx` for `/help` rendering all four settings-backed sections, plain-language content, consistent fee/COD wording, one `h1` with section `h2`s, Home/Catalogue links, metadata, and the footer Help & Policies link present from the shared shell (depends on T032, T035, T060, T063; FR-050, FR-051, SC-007; contracts/routes.md).
- [ ] T114 [P] [US6] TEST — Write failing Playwright scenarios in `tests/e2e/help.spec.ts` following the footer link from `/` and a product page to `/help`, verifying all sections, return-to-home and return-to-catalogue navigation, keyboard access, and no horizontal scrolling at 320 px and mobile/desktop viewports (depends on T032, T063; FR-050, FR-051, SC-006, SC-007; contracts/routes.md).

### Implementation for User Story 6

- [ ] T115 [US6] IMPL — Implement `src/app/help/page.tsx` reading store settings and rendering Delivery, Returns, Privacy, and Contact sections with logical headings, fee/COD consistency, Home/Catalogue links, metadata, and responsive token layout (depends on T113, T114, T035, T046, T041; FR-050, FR-051, FR-061, SC-006, SC-007).

**Checkpoint**: All six user stories are independently functional.

---

## Phase 9: Polish & Cross-Cutting Concerns

**Purpose**: Close cross-cutting responsive, accessibility, security, performance, documentation, validation, and CI gates across all stories. TDD still applies to fixes: verification tests are written first and regression tests accompany repairs.

### Cross-Cutting Verification Tests (write first and confirm failing) ⚠️

- [ ] T116 [P] TEST — Write failing responsive/layout Playwright suite in `tests/e2e/responsive.spec.ts` for `/`, `/catalogue`, `/products/tailored-linen-shirt`, `/cart`, `/checkout`, `/order-confirmation/<reference>`, and `/help` at 320, 375, 768, 1024, and 1440 px: no horizontal scroll/overflow, exactly one visible `h1`, landmarks/skip link, logical headings, 44 × 44 px touch targets at mobile widths, 200% zoom reflow, and reduced-motion behavior (depends on T086, T095, T111, T112, T115; FR-052 to FR-055, FR-059, FR-060, SC-006, SC-007; contracts/ui-contracts.md Viewport Verification).
- [ ] T117 [P] TEST — Write failing accessibility Playwright suite in `tests/e2e/accessibility.spec.ts` running axe with WCAG 2.2 AA tags to zero critical/serious violations across every route and state (empty, no-results, out-of-stock, invalid-line, validation-error, order-failure, not-found), plus keyboard-only purchase journey, focus-indicator checks, live-region announcements, arrow-key radios, and focus management after errors/removals (depends on T086, T095, T111, T112, T115; FR-053 to FR-058, SC-007; contracts/ui-contracts.md Accessibility Contract).
- [ ] T118 [P] TEST — Write failing security/integration tests in `tests/integration/security.test.ts` for security headers/CSP and production cookie flags, no exposed secrets or third-party scripts, no payment-card fields, PII absent from logs/URLs/action responses, fail-closed rate-limit secret, UUID/reference validation, and parameterized queries rejecting injection attempts (depends on T003, T011, T106, T107, T111, T112; FR-040 to FR-045, FR-049; Constitution V; contracts/server-actions.md Security Notes).

### Cross-Cutting Fixes and Performance

- [ ] T119 IMPL — Fix all responsive and accessibility failures surfaced by T116/T117 in `src/app/**`, `src/components/**`, and `src/app/globals.css` (tokens, layouts, focus order, labels, targets, reduced motion), adding regression tests for each defect; rerun both suites green (depends on T116, T117; FR-052 to FR-060, SC-006, SC-007).
- [ ] T120 IMPL — Fix all security failures surfaced by T118 in `next.config.ts`, `src/lib/cookies.ts`, `src/features/**/actions.ts`, and `src/db/repositories/*.ts` (headers, cookie flags, secret handling, safe logging/errors, validation guards), adding regression tests; rerun T118 green (depends on T118, T003, T011; Constitution V; FR-040 to FR-045, FR-049).
- [ ] T121 TEST-PERF — Complete Lighthouse CI assertions and local `lighthouse` script in `lighthouserc.json`, `package.json`, and `.github/workflows/ci.yml` for mobile runs of `/`, `/catalogue`, product details, `/cart`, and `/checkout` (performance ≥ 0.90, LCP ≤ 2.5 s, CLS ≤ 0.1, TBT ≤ 200 ms, initial route JS ≤ 150 KB compressed, initial transfer ≤ 1 MB on listing/product pages), run the built seeded app, and record failing budgets (depends on T008, T119, T120; Constitution VII; SC-008; R-15).
- [ ] T122 IMPL — Optimize LCP, CLS, TBT, initial JavaScript, and transfer from T121 findings across `src/app/layout.tsx`, route pages, shared components, `next/image` usage, local fonts, and Server Component boundaries (keep client islands minimal, priority LCP imagery, dimensions/fixed ratios, no third-party scripts), then rerun Lighthouse and confirm every budget (depends on T121; FR-060, FR-062, SC-008; Constitution VII, R-15).

### Documentation and Manual Validation

- [ ] T123 DOC — Create `specs/001-fashion-store-mvp/traceability.md` mapping every FR-001–FR-065, SC-001–SC-012, user story acceptance scenario, route, Server Action, and UI contract area to its automated test(s) or documented manual evidence, with no unresolved gaps (depends on T117, T118, T122; Constitution X; plan.md Traceability).
- [ ] T124 [P] DOC — Write `README.md` covering purpose, Node 24 prerequisite, single setup path, environment variables from `.env.example`, npm scripts, repository structure, verification commands, and links to `specs/001-fashion-store-mvp/` and docs (depends on T002, T008; Constitution Development Standards; quickstart.md).
- [ ] T125 [P] DOC — Write `docs/design-system.md` documenting the single `@theme` token source in `src/app/globals.css`, reusable component inventory, variants/states, terminology standards, responsive grid, and accessibility rules from `contracts/ui-contracts.md` (depends on T017, T063; Constitution III/VI).
- [ ] T126 [P] DOC — Write `docs/image-credits.md` from `public/images/asset-manifest.json` listing every local hero/collection/product image and self-hosted font, its source, licence, and attribution requirements (depends on T031; Constitution II/V; R-12).
- [ ] T127 [P] DOC — Write `docs/accessibility-checklist.md` recording manual keyboard-only, screen-reader (landmarks/headings/live regions/errors), 200% zoom/reflow, contrast, reduced-motion, and 44 px target verification per route and state, with pass/fail notes and date (depends on T117, T119; Constitution IV; SC-007; quickstart.md Manual Accessibility Checklist).
- [ ] T128 [P] DOC — Conduct and document anonymized usability sessions with at least five first-time shoppers in `docs/usability-evidence.md`: task script, consent/anonymization, completion results for SC-001 (first purchase under 4 minutes) and SC-012 (find a named product within 30 seconds), observed issues, and follow-up actions (depends on T119, T122; SC-001, SC-012; Constitution X; quickstart.md Usability Validation).
- [ ] T129 VALIDATE — Execute the complete `quickstart.md` first-time setup, seed, automated commands, and manual US1–US6 walkthroughs on a clean environment; correct any inaccurate commands/paths in `quickstart.md` and `README.md`; record final evidence and any environment notes in `docs/accessibility-checklist.md` or `specs/001-fashion-store-mvp/traceability.md` as appropriate (depends on T122, T124, T127; quickstart.md; SC-001, SC-012).
- [ ] T130 CLEANUP — Remove dead code, TODOs, unused dependencies, and stray generated caches under `src/**`, `tests/**`, `.specify/scripts/python/__pycache__`; align naming/tokens/components with plan and contracts; run `npm run lint`, `npm run typecheck`, `npm test`, and `npm run build` with zero errors/warnings (depends on T119, T120, T122, T129; Constitution III/Development Standards).
- [ ] T131 CI — Finalize `.github/workflows/ci.yml` to run the full ordered gate on push/PR: install with lockfile, traceability check, lint, typecheck, unit/component/integration tests with coverage, build, Playwright E2E mobile/desktop plus axe, Lighthouse CI budgets, `npm audit`, and secret scan; upload reports and fail on regressions (depends on T008, T117, T121, T123, T130; Constitution Testing & Quality Gates; plan.md CI).
- [ ] T132 VALIDATE — Run the final Definition of Done gate from a clean install (`npm ci`, lint, typecheck, tests, build, E2E, accessibility, Lighthouse, audit/secret scan), confirm every traceability row resolves, budgets pass, docs exist, and no out-of-scope features were added; record pass/fail evidence and sign-off in `specs/001-fashion-store-mvp/traceability.md` (depends on T127, T128, T129, T130, T131; Constitution X; final gate).

**Checkpoint**: Definition of Done verified; MVP deliverable complete.

---

## Dependencies & Execution Order

### Phase Dependencies

- **Phase 1 Setup (T001–T008)**: starts immediately; T002 follows T001, T003–T007 parallelize after T002, and T008 closes the phase.
- **Phase 2 Foundational (T009–T063)**: depends on T008 and BLOCKS every user story. Internal chain: utilities/tokens (T009–T017) → schema tests and schema (T018–T025) → migration/client/test DB (T026–T029) → seed/assets/factories (T030–T033) → settings/catalogue/cart-read repositories (T034–T039) → UI primitives (T040–T054) → navigation primitives (T055–T060) → shell/global states (T061–T063).
- **Phase 3 US1 (T064–T071)**: depends on Foundational, especially T017, T035, T037, T063. Delivers the MVP increment.
- **Phase 4 US2 (T072–T076)**: depends on Foundational and uses US1's `ProductCard`/`ProductGrid` from T068 (homepage T076 also uses T037/T035); its tests T072–T073 can be authored after Foundation/T068.
- **Phase 5 US3 (T077–T086)**: depends on Foundational (shell, primitives, repositories); product E2E depends on T063.
- **Phase 6 US4 (T087–T095)**: depends on US3 T081–T082 (cart schema/domain/add action) and T086 for E2E.
- **Phase 7 US5 (T096–T112)**: depends on US3 T081–T086 and US4 T089–T095 (valid cart and UI); all checkout/rate-limit/order code builds on Foundational DB and pricing.
- **Phase 8 US6 (T113–T115)**: depends on Foundational T035, T060, T063 (settings repository, footer link, shell); independent of US3–US5.
- **Phase 9 Polish (T116–T132)**: depends on all desired stories; T119–T132 depend on their preceding verification/test tasks.

### User Story Dependency Graph

```text
Setup T001-T008
  └─> Foundational T009-T063
        ├─> US1 Catalogue T064-T071
        │     └─> US2 Homepage T072-T076 (uses T068 ProductCard/ProductGrid)
        ├─> US3 Product details/add to cart T077-T086
        │     └─> US4 Cart T087-T095
        │           └─> US5 COD checkout/confirmation T096-T112
        └─> US6 Help & Policies T113-T115

All user stories ──> Polish T116-T132
```

### Within Each User Story

- `TEST` tasks are written and run RED first; an `IMPL` task starts only after its guarding test(s) exist and fail.
- Pure domain/schema modules precede repositories, services, Server Actions, and pages; shared primitives precede composition.
- Story checkpoints must pass their independent test criteria before moving to the next dependent story.
- No task edits a file concurrently with another `[P]` task; where implementation shares a file (e.g. `src/db/schema.ts`, `src/features/cart/domain.ts`), the dependent task is not marked `[P]`.

### Parallel Opportunities

- **Setup**: T003, T004, T005, T006, T007 after T002.
- **Foundational**: T010/T011/T012 after T009; T014/T015 after T013; T019/T020/T021 after T017; T031/T032/T033 after T030 (T033 after T029); T042 with T041; T049 with T048; T053/T054 after T052; T056/T057 after T055; T060 with T059; T063 with T062 after T061.
- **US1**: tests T064/T065/T066 together; T070 can run alongside T067/T068; T067/T068 together; T069 follows T067; T071 is the integration close.
- **US2**: tests T072/T073 together; implementations T074/T075 together; T076 integrates.
- **US3**: tests T077/T078/T079/T080 together; T083 alongside T081/T082; T084 alongside T083; T085 follows T082; T086 integrates.
- **US4**: tests T087/T088/T089/T090 together; implementations are sequential where they share schema/domain/service files (T091→T092→T093→T094→T095).
- **US5**: tests T096–T101 together; T102/T103/T104/T105 together after tests; T106→T107; T108 follows T107; T109/T110 together; T111/T112 together.
- **US6**: tests T113/T114 together; T115 after both.
- **Polish**: verification tests T116/T117/T118 together; T119/T120 after their tests; T124–T128 documentation tasks parallelize after their prerequisites; T121/T122 then T129–T132 close the gate.

---

## Parallel Examples per User Story

```bash
# US1 tests (different files, no dependencies between them)
Task T064: pure catalogue domain tests in src/features/catalogue/filter.test.ts
Task T065: catalogue component tests in tests/components/catalogue.test.tsx
Task T066: catalogue E2E tests in tests/e2e/catalogue.spec.ts

# US1 domain + card/grid implementations (different files; both depend on their tests)
Task T067: pure filtering in src/features/catalogue/filter.ts
Task T068: ProductCard/ProductGrid in src/components/catalogue/
```

```bash
# US2 tests and components
Task T072: homepage component/page tests in tests/components/home.test.tsx + tests/integration/home-page.test.tsx
Task T073: homepage E2E tests in tests/e2e/home.spec.ts
Task T074: Hero in src/components/home/Hero.tsx
Task T075: CategoryCards in src/components/home/CategoryCards.tsx
```

```bash
# US3 tests (different files)
Task T077: schema/domain tests in src/features/cart/schema.test.ts + domain.test.ts
Task T078: add-to-cart integration tests in tests/integration/cart-actions.test.ts
Task T079: product component tests in tests/components/product.test.tsx
Task T080: product E2E tests in tests/e2e/product.spec.ts
```

```bash
# US4 tests (different files)
Task T087: unit tests in tests/unit/cart-mutations.test.ts
Task T088: action integration tests in tests/integration/cart-actions.test.ts
Task T089: component/page tests in tests/components/cart.test.tsx + tests/integration/cart-page.test.tsx
Task T090: cart E2E tests in tests/e2e/cart.spec.ts
```

```bash
# US5 unit/integration tests and independent implementations
Task T096: order-reference tests        Task T097: checkout schema tests
Task T098: rate-limit tests             Task T099: place-order integration tests
Task T100: checkout component tests     Task T101: checkout E2E tests
# After tests pass red:
Task T102: order-reference.ts           Task T103: schema.ts
Task T104: rate-limit feature/repo      Task T105: orders repository
```

```bash
# US6 tests and Polish verification tests
Task T113: Help integration test in tests/integration/help-page.test.tsx
Task T114: Help E2E test in tests/e2e/help.spec.ts
Task T116: responsive/layout tests      Task T117: accessibility axe/keyboard tests
Task T118: security tests
```

---

## Implementation Strategy

### MVP First (User Story 1)

1. Complete Phase 1 Setup (T001–T008).
2. Complete Phase 2 Foundational (T009–T063) — blocks every story.
3. Complete Phase 3 US1 Catalogue (T064–T071).
4. **STOP and VALIDATE**: run `catalogue.spec.ts`, component/domain tests, and the US1 quickstart walkthrough; the catalogue browsing MVP is demoable.
5. Deploy/demo if ready, then continue with US2–US6 by priority.

### Incremental Delivery

1. Setup + Foundational → toolchain, DB/seed, shell, primitives ready.
2. US1 → independent catalogue search/filter/sort milestone (MVP).
3. US2 → homepage promotion/collection discovery.
4. US3 → product details/variant selection/add to cart.
5. US4 → cart quantity/removal/totals and invalid-line protection.
6. US5 → COD checkout, idempotent order placement, confirmation.
7. US6 → Help & Policies trust page.
8. Polish → responsive/accessibility/security/performance gates, traceability, documentation, usability evidence, CI, final Definition of Done.

### Parallel Team Strategy

1. Team completes Setup + Foundational together; keep TDD pairing/review on schema and shared tokens.
2. After Foundational: one stream starts US1, another US3, another US6. US1's `ProductCard`/`ProductGrid` unblocks US2; US3's cart schema/domain/action unblocks US4; US4's cart page unblocks US5 E2E/page integration.
3. Keep shared-file edits sequential (`src/db/schema.ts`, `src/features/cart/domain.ts`, `src/features/cart/actions.ts`, `src/app/globals.css`, `specs/001-fashion-store-mvp/traceability.md`).
4. Merge only when each story's checkpoint tests and format validation pass.

---

## Notes

- `[P]` marks genuinely file-independent tasks; never parallelize edits to the same file even if IDs are adjacent.
- Every task has a unique sequential ID, exact file path(s), explicit dependency list, and story label only in story phases.
- Tests are mandatory and must fail first; any bug fix during implementation adds a failing regression test before the fix.
- Constraints already canonical in `data-model.md` are referenced by exact `table.field` citations in implementing tasks rather than duplicated or weakened.
- No paid external services, analytics, card/bank/wallet fields, accounts, admin UI, email/SMS, discounts, multiple currencies, or other out-of-scope features are introduced by any task.
- PowerShell 5.1 file validation: strict UTF-8 (no BOM), LF-only, no trailing whitespace, exactly one final newline, sequential IDs T001–T132.
