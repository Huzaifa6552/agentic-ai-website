# Quickstart Validation Guide: Fashion Store MVP

**Feature**: [spec.md](./spec.md) | **Plan**: [plan.md](./plan.md) | **Date**: 2026-12-20

This guide explains how to run the finished MVP locally and prove it satisfies the specification
end-to-end. It contains setup commands, validation scenarios mapped to user stories and
requirements, and manual accessibility checks. Implementation details live in
[plan.md](./plan.md), [data-model.md](./data-model.md), [research.md](./research.md), and
[contracts/](./contracts/).

## Prerequisites

| Tool                | Version                     | Notes                                                                                            |
| ------------------- | --------------------------- | ------------------------------------------------------------------------------------------------ |
| Node.js             | 24 LTS                      | Pinned in `.nvmrc` and `package.json` `engines`; includes npm                                    |
| npm                 | 11.x (bundled with Node 24) | Uses the committed `package-lock.json`                                                           |
| Git                 | any recent version          | Optional locally; required for branch/PR workflow                                                |
| Playwright browsers | installed by command below  | `npx playwright install chromium` (plus `firefox webkit` for the full desktop matrix if desired) |

No database server, Docker, payment provider, email service, or paid external service is
required. The database is a local SQLite file created by the setup commands. Linux, macOS, and
Windows (PowerShell) are supported; commands below are shown for a POSIX shell with PowerShell
notes where they differ.

## Environment Variables

Copy `.env.example` to `.env.local` (gitignored) and adjust values as needed:

| Variable               | Development value                                                | Purpose                                                                                                            |
| ---------------------- | ---------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------ |
| `DATABASE_PATH`        | `./data/store.db`                                                | SQLite file location; directory is created if missing                                                              |
| `NEXT_PUBLIC_SITE_URL` | `http://localhost:3000`                                          | Canonical origin used for metadata                                                                                 |
| `CART_COOKIE_SECURE`   | `false` in local HTTP development (default `true` in production) | Adds `Secure` to the `fs_cart_id` cookie; set to `true` behind HTTPS                                               |
| `RATE_LIMIT_SECRET`    | 32+ random bytes as hex (placeholder in `.env.example`)          | HMAC key for hashing client IPs in checkout rate limiting; never commit a real value or prefix with `NEXT_PUBLIC_` |

PowerShell equivalents for setup steps:

```powershell
Copy-Item .env.example .env.local
node -e "console.log(require('crypto').randomBytes(32).toString('hex'))"
```

Paste the generated value into `RATE_LIMIT_SECRET` in `.env.local`. `.env*` files are ignored by
git except `.env.example`.

## First-Time Setup

```sh
nvm use            # or otherwise switch to Node 24 LTS; PowerShell: nvm use 24
npm ci             # or `npm install` to resolve from the lockfile
cp .env.example .env.local
# edit .env.local: set RATE_LIMIT_SECRET (see above); keep CART_COOKIE_SECURE=false for local HTTP
npm run db:setup   # runs migrations and idempotent seed
npx playwright install chromium
npm run dev        # http://localhost:3000
```

`npm run db:setup` creates `data/store.db`, applies Drizzle migrations, and upserts the sample
store settings, categories, collections, products, images, and variants. It is safe to run
repeatedly; it never deletes orders or duplicates catalogue rows.

## npm Scripts

| Script                                    | What it does                                                                        |
| ----------------------------------------- | ----------------------------------------------------------------------------------- |
| `npm run dev`                             | Start the development server on `http://localhost:3000`                             |
| `npm run build`                           | Create a production build; route first-load JS sizes are printed for budget review  |
| `npm start`                               | Serve the production build (use after `npm run build`)                              |
| `npm run lint`                            | ESLint (flat config, Next.js + TypeScript rules)                                    |
| `npm run format` / `npm run format:check` | Prettier write / verify (includes Tailwind class sorting)                           |
| `npm run typecheck`                       | `tsc --noEmit` in strict mode                                                       |
| `npm run test`                            | Vitest unit, component, and integration tests (single run)                          |
| `npm run test:watch`                      | Vitest watch mode during TDD                                                        |
| `npm run test:e2e`                        | Playwright end-to-end journeys at mobile and desktop viewports, including axe scans |
| `npm run test:perf`                       | Lighthouse CI against the production build using `lighthouserc.json`                |
| `npm run db:generate`                     | Generate a Drizzle migration from schema changes                                    |
| `npm run db:migrate`                      | Apply pending migrations                                                            |
| `npm run db:seed`                         | Upsert sample data (idempotent)                                                     |
| `npm run db:setup`                        | `db:migrate` then `db:seed`                                                         |
| `npm run db:reset`                        | Delete the local SQLite file (and WAL/SHM files), recreate it, migrate, and seed    |
| `npm run verify`                          | `format:check` + `lint` + `typecheck` + `test` + `build`                            |

For E2E and performance runs, Playwright/Lighthouse start the app with a dedicated test database
and seeded data; see `playwright.config.ts` and `lighthouserc.json`. Use `npm run db:reset` to
return local manual testing to a clean seeded state (this deletes local orders and carts).

## Seeded Fixtures for Manual Checks

The seed includes 16 products across four categories (Women, Men, Accessories, Footwear) and
three collections (`new-season-essentials`, `weekend-edit`, `timeless-basics`). Stable fixtures:

| Fixture                                           | URL / how to find it                                                                    | Expected behaviour                                                                                                             |
| ------------------------------------------------- | --------------------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------ |
| Fully out of stock                                | `/products/heritage-knit-scarf`                                                         | Visible in catalogue with "Out of Stock"; details page shows out-of-stock status and disabled "Add to Cart"                    |
| Single option in both dimensions                  | `/products/everyday-leather-belt`                                                       | Size "One Size" and colour "Black" are preselected; Add to Cart works immediately                                              |
| Partial stock + multiple images + two collections | `/products/tailored-linen-shirt`                                                        | Some size/colour combinations are unavailable/marked out of stock; gallery has multiple images; appears in two collections     |
| Equal price tie-break                             | `/products/classic-crew-tee` and `/products/essential-cotton-tee`                       | Both share the same price; `Price: Low to High` and `Price: High to Low` list "Classic Crew Tee" before "Essential Cotton Tee" |
| Long content                                      | Product with "Relaxed-Fit Organic Cotton Overshirt with Contrast Stitching" in its name | Name/description wrap without clipping or horizontal scroll at 320 px                                                          |
| Latest collections order                          | Homepage "Latest Collections"                                                           | Shows `new-season-essentials`, then `weekend-edit`, then `timeless-basics` (three newest first)                                |

Store settings include the flat delivery fee, hero content, product-page delivery/returns
summaries, and the Help & Policies text. Updating the `store_settings` row changes those values
everywhere (hero, fee, help content) without code changes.

## Automated Verification

Run before manual checks, and in this order locally to mirror CI:

```sh
npm run verify        # format:check, lint, typecheck, unit/component/integration tests, build
npm run test:e2e      # Playwright journeys + axe at mobile and desktop viewports
npm run test:perf     # Lighthouse CI budgets
npm audit --audit-level=high
```

Expected outcomes:

- **Static checks**: zero errors and zero new warnings.
- **Vitest**: all suites pass. Suites cover pure pricing/totals, catalogue filter/search/sort,
  checkout validation, cart domain rules, repositories/actions against a temporary SQLite
  database, component accessibility/state behaviour, order-placement transaction/idempotency/
  rollback, and rate limiting.
- **Playwright**: all critical journeys pass at 390 × 844 and 1440 × 900, no horizontal overflow
  at 320, 375, 768, 1024, and 1440 px, and axe reports zero critical or serious WCAG 2.2 AA
  violations.
- **Lighthouse CI**: homepage, catalogue, product details, cart, and checkout meet performance
  score ≥ 0.90, LCP ≤ 2.5 s, CLS ≤ 0.1, TBT ≤ 200 ms (lab proxy for INP), initial route
  JavaScript ≤ 150 KB compressed, and initial transfer ≤ 1 MB on listing and product pages.
- **Dependency audit**: no high or critical vulnerabilities.

`specs/001-fashion-store-mvp/traceability.md` (created with the test suites) maps every
acceptance scenario, functional requirement (FR-001 to FR-065), and success criterion (SC-001 to
SC-012) to automated tests or documented manual checks.

## Manual Validation Walkthrough

Run `npm run db:reset` and `npm run dev` first. Use a fresh private browser window with no stored
cart cookie. Each section lists the story, requirements, and expected observable outcome.

### 1. US1 — Browse, filter, search, and sort the catalogue (P1; FR-012 to FR-021)

1. Seed check: the top-level heading does not count products; the result summary reads
   "16 products" and every card shows an image, name, price with two decimals and currency
   symbol, category, and links to a product page.
2. Open `/catalogue` directly and through "Shop All Products"/"All Products": no filter is
   active, no active-filter chips, grid is responsive (1 column at 320 px, 2 at 480–767 px, 3 at
   768–1023 px, 4 at ≥1024 px).
3. Select category **Women** and apply: only Women products remain, the count decreases
   accordingly, the category chip reads "Category: Women" and is removable; the same filtered
   view opens from the header/homepage category link `/catalogue?category=women`.
4. Search `shirt` then `  SHIRT  ` (mixed case, spaces): the same name-matching products appear
   and the count reflects them. Search `%` or `_`: treated as literal text (no error; likely zero
   results unless a name contains the character).
5. Sort **Price: Low to High** then **Price: High to Low**: prices are ordered ascending /
   descending; for the equal-priced `classic-crew-tee` and `essential-cotton-tee`,
   **Classic Crew Tee** appears before **Essential Cotton Tee** in both directions.
6. Combine category **Men**, a search term such as `shirt`, and a price sort: all three apply at
   once, all chips are visible, the count matches the displayed cards. Removing the category chip
   preserves search and sort; "Clear all" restores the full catalogue.
7. Search `zzzznotaproduct`: page shows "0 products" and a plain-language no-results panel
   ("No products match your search and filters.") with a "Clear search and filters" link that
   restores the full catalogue.
8. Out-of-stock visibility: `heritage-knit-scarf` remains in results with a visible
   "Out of Stock" badge on its card.
9. Collection view: follow "Latest Collections" → **New Season Essentials** or open
   `/catalogue?collection=new-season-essentials`: only that collection's products, its name
   shown as the page context, collection chip visible, back/clear to full catalogue.
10. Unknown query values (`?category=unknown&sort=bogus&q=`): no error page; sort falls back to
    Recommended, the unknown category shows as an active chip and yields zero results with a
    clear action.

### 2. US2 — Homepage promotion and collections (P2; FR-005, FR-007 to FR-011)

1. Open `/`: hero shows promotional headline, supporting text, image, and at least one CTA
   button that opens `/catalogue`.
2. "Featured Products" shows up to 8 featured product cards (image, name, price, category/
   out-of-stock label); each opens its product details page.
3. "Latest Collections" shows exactly the three newest collections in order: New Season
   Essentials, Weekend Edit, Timeless Basics; each has preview image, name, and link to
   `/catalogue?collection=<slug>` showing only its products.
4. "Shop by Category" (and header navigation) lists every active category; each opens the
   catalogue pre-filtered.
5. Empty-section behaviour is proven by automated tests (temporarily setting no featured flags /
   removing collection membership hides those sections; hero stays usable): optional manual
   check using a SQLite client against `data/store.db`, then `npm run db:reset`.

### 3. US3 — Product details, variants, and add to cart (P3; FR-022 to FR-029)

1. Open `/products/tailored-linen-shirt`: breadcrumb, main image, thumbnail strip, name,
   description, price, category, size and colour options, delivery summary, returns summary,
   and Help link are visible. Activating each thumbnail changes the main image without page
   navigation; the selected thumbnail is indicated (`aria-pressed`).
2. Try "Add to Cart" with no size/colour selected: cart count is unchanged and a message tells
   you what to choose (for example "Choose a size and colour to add this item to your cart.");
   focus moves to the missing fieldset.
3. Choose a size: colours/combinations with zero stock become unavailable with a visible
   "(Out of stock)"/disabled state and cannot be submitted; choose an in-stock size and colour
   and see "In stock" or "Only N left".
4. Add to cart: header count increases by 1, a success message "Added to cart." appears with a
   "View Cart" link; check `/cart` shows the selected size/colour with quantity 1.
5. Add the **same** variant again: count increases and the cart still has **one** line with
   quantity 2. Add the same product with a **different** size or colour: a second, separate cart
   line appears.
6. Add repeatedly until the variant's stock limit is reached, then add once more: quantity stops
   at available stock and the message "Only N of this item are available." is shown/announced.
7. Open `/products/everyday-leather-belt`: both single options are preselected, so Add to Cart
   succeeds immediately.
8. Open `/products/heritage-knit-scarf`: "Out of Stock" status is visible and "Add to Cart" is
   disabled (cannot be activated by pointer or keyboard).
9. Open `/products/does-not-exist`: HTTP 404 with "Product not found", plain-language text, and
   a "Back to Catalogue" link.

### 4. US4 — Manage the cart (P4; FR-030 to FR-039)

1. With two variants in the cart, open `/cart`: each line shows image, name linking to product,
   selected size, colour, unit price, quantity controls, line total, and a separate "Remove"
   button. Header accessible name reports the total unit count.
2. Press "Increase quantity": line total, subtotal, total, and header count update
   automatically; the live region announces the update. Press "Decrease quantity": totals and
   count decrease. At quantity 1 the decrease button is disabled; the server also rejects going
   below 1.
3. Attempt to increase past stock: quantity stays at the maximum and "Only N of this item are
   available." is shown/announced.
4. Press "Remove" on a line: the line disappears immediately, totals and header count
   recalculate. Remove the last line: empty-cart message with "Browse Products" appears, no
   summary/checkout control, cart cookie is cleared.
5. Refresh and navigate between pages: cart lines, quantities, totals, and header count persist
   on the same browser/device.
6. Price and stock re-check (optional manual, automated in tests): using a SQLite client lower a
   cart line's variant stock below its quantity (or to 0) and refresh `/cart`. The affected line
   is flagged "Only N left in stock" / "No longer available", excluded from the payable
   subtotal/delivery/total, and "Proceed to Checkout" is disabled with an explanation. Reduce the
   quantity or remove the line to make checkout available again. Restore data with
   `npm run db:reset`.
7. Empty cart direct request: visiting `/cart` with no cart shows the empty state; visiting
   `/checkout` directly redirects to `/cart?checkout=blocked` with the plain-language notice and
   no order form.

### 5. US5 — Cash on Delivery checkout and confirmation (P5; FR-040 to FR-049)

1. From a valid cart choose "Proceed to Checkout": `/checkout` shows Full Name, Email, Phone,
   Delivery Address, an itemized Order Summary (line items with size, colour, quantity, unit
   price, line total; Subtotal; Delivery; Total), and "Cash on Delivery" as the only payment
   method. Confirm no card/bank/wallet fields exist in the page.
2. Submit with blank Full Name, malformed Email (`not-an-email`), short Phone (`123`), and a
   valid Delivery Address: no order is placed; an error summary ("There is a problem with your
   details") lists every invalid field with links, the summary is announced, focus moves to the
   first invalid field (Full Name), each field shows its plain-language inline error, and the
   valid Delivery Address (and other valid entries) remain populated.
3. Correct the fields with a valid name, email, and phone (for example `+44 20 7946 0958`) and
   submit: "Place Order" disables and shows a visible pending indicator; on success the browser
   navigates to `/order-confirmation/FS-XXXXXXXXXX`; the cart is emptied and the header count is 0.
4. Review the confirmation: order reference, placed date, status "Placed", customer name, email,
   phone, delivery address, each item's name/size/colour/quantity/unit price/line total,
   subtotal, delivery fee, total, payment method "Cash on Delivery", and a clear statement that
   payment is due in cash on delivery.
5. Refresh the confirmation page: identical details remain available. Use the browser Back button
   / re-open the same confirmation URL: still the same order. No second reference or order is
   created (covered by automated idempotency tests; manual check confirms unchanged reference).
6. Order immutability: change a product's price or name in `data/store.db` via a SQLite client
   and refresh the confirmation: stored snapshot values do not change. Restore with
   `npm run db:reset`.
7. Placement failure (optional manual timing check): open `/checkout` with a valid cart, then
   using a SQLite client set a cart item's variant stock to 0 (or below cart quantity), then
   submit the form. A plain-language alert names the affected item and next step, no order is
   created, the cart still contains the items, and the entered form details remain. Automated
   integration/E2E tests cover this and the concurrent-stock-conflict rollback.
8. Rate limiting (optional manual, fresh DB): submit the checkout form with invalid fields 10
   times from the same browser/IP within 10 minutes; the 11th attempt shows "Please wait a few
   minutes before trying again." with the form preserved and no order. `npm run db:reset` clears
   local counters. Automated tests cover the 10-allowed/11th-denied boundary and the global cap.
9. Empty/invalid cart gate: direct `/checkout` requests with no cart, an empty cart, or an
   invalid line always redirect to `/cart?checkout=blocked` with a plain-language explanation
   and no order form. No guest account or sign-in is requested at any point.

### 6. US6 — Help & Policies (P6; FR-050, FR-051)

1. From any page, activate "Help & Policies" in the footer: `/help` opens.
2. Verify four clearly titled sections: **Delivery**, **Returns**, **Privacy**, and **Contact**,
   in plain language.
3. Delivery begins with the current flat fee formatted exactly as in the cart/checkout and
   states that payment is Cash on Delivery. Changing `delivery_fee_minor` in `store_settings`
   updates this sentence and all totals on next render (optional manual DB check).
4. Use header/footer navigation or "Back to Catalogue" to return to shopping.

## Manual Accessibility Checklist

Complete for every route/state before approving a PR; record results in
`docs/accessibility-checklist.md` (the automated axe runs cover only detectable issues).

- **Keyboard only** (unplug mouse / do not use touch): Tab from page start reveals the skip link
  first; Enter moves focus to `main`. Tab order follows visual order. Complete the full journey
  catalogue → product → choose size/colour with arrow keys → Add to Cart → cart quantity/remove
  → checkout form → validation summary → first invalid field → submit → confirmation. Use the
  mobile menu: Enter/Space toggles, Tab reaches links, Escape closes and returns focus. Verify
  the focus ring is visible on every link, button, radio, input, select, and summary.
- **Screen reader smoke test** (for example NVDA + Firefox or VoiceOver + Safari): landmarks and
  heading outline are announced; one `h1`; product cards read name, price, category, stock
  status; cart link announces item count; Add to Cart, quantity changes, stock-limit messages,
  cart removals, and validation errors are announced by the live regions; radio fieldset
  legends are read with option state; error summary links and field errors are associated.
- **Zoom and reflow**: at 200% browser zoom and at 320 px width, all text is readable, controls
  remain usable, nothing is clipped or requires horizontal page scrolling; long product names
  and descriptions wrap.
- **Colour and contrast**: spot-check primary/secondary buttons, links, muted text, input
  borders, badges, error/success alerts, and focus rings with a contrast checker against the
  token pairings (≥ 4.5:1 normal text, ≥ 3:1 large text/UI). Confirm statuses/errors are never
  communicated by colour alone (text/icon present).
- **Images**: hero, product, collection, thumbnail, and cart images expose meaningful alt text;
  decorative icons are hidden from the accessibility tree; simulate a broken image and confirm
  layout remains stable with alt/placeholder visible.
- **Motion and timing**: enable `prefers-reduced-motion: reduce`; spinner/transitions do not
  animate and nothing relies on motion. Pending actions show visible progress for operations
  longer than 100 ms.
- **Responsive matrix**: check `/`, `/catalogue`, `/products/tailored-linen-shirt`, `/cart`,
  `/checkout`, a confirmation page, and `/help` at 320, 375, 768, 1024, and 1440 px for no
  horizontal scroll, overlap, or clipping; all touch targets at least 44 × 44 px at mobile
  widths.

## Usability Validation (SC-001 and SC-012)

These success criteria are human outcomes and are verified with real first-time shoppers rather
than only automated tests (after the automated suite passes and the seeded store is running):

1. **Participants**: at least five first-time shoppers who have not seen the store before, on the
   device type they normally use (include mobile users).
2. **SC-012 — find a named product**: ask each participant to find a specified seeded product
   (for example "Classic Crew Tee") using search or category navigation. Record whether it was
   found within 30 seconds; target ≥ 90% success.
3. **SC-001 — complete a purchase without assistance**: ask each participant to buy one or two
   items from the homepage and place the order with Cash on Delivery, without help. Record
   completion and elapsed time; target ≥ 90% complete in under 4 minutes. Reset the local store
   between sessions (`npm run db:reset`) so stock and carts start clean.
4. **Record**: log anonymized participant/device, task, success, elapsed time, and any observed
   hesitation or confusion in `docs/usability-evidence.md`. Do not record names, emails, phone
   numbers, or addresses from test checkouts.
5. **Act on findings**: usability defects are traced back to the specification/plan, fixed, and
   re-tested through the normal workflow.

Automated checks support these outcomes (responsive layout, keyboard/accessibility scans,
interaction timing with a 200-product fixture) but do not replace the human sessions above.

## Troubleshooting

| Symptom                                                                  | Likely cause and fix                                                                                                                                                        |
| ------------------------------------------------------------------------ | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `npm ci` or `better-sqlite3` install/build fails                         | Not on Node 24 LTS. Run `node --version`, switch with `nvm use` (or install Node 24), delete `node_modules`, and reinstall.                                                 |
| `SQLITE_CANTOPEN` / database file missing                                | Ensure `data/` is writable and `DATABASE_PATH` points to a valid file path; run `npm run db:setup`. Create the parent directory if you changed the path.                    |
| Checkout always says "Please wait a few minutes..." while testing        | You reached the rate limit (10 attempts per IP per 10 minutes; invalid submissions count). Wait for the window to pass or run `npm run db:reset` locally to clear counters. |
| Server error about `RATE_LIMIT_SECRET`                                   | Copy `.env.example` to `.env.local` and set a 32+ byte hex secret; restart `npm run dev`.                                                                                   |
| Cart never persists or count stays 0 on `http://localhost:3000`          | `CART_COOKIE_SECURE=true` makes the cookie HTTPS-only. Set `CART_COOKIE_SECURE=false` for local HTTP development and clear site cookies.                                    |
| Port 3000 already in use                                                 | Stop the other process or run `npm run dev -- -p 3001` and update `NEXT_PUBLIC_SITE_URL`; keep Lighthouse/Playwright ports free for `test:perf` / `test:e2e`.               |
| Playwright says browser executable is missing                            | Run `npx playwright install chromium` (and `firefox webkit` if running the full browser matrix).                                                                            |
| Homepage featured/collections sections are missing after manual DB edits | Data was modified or seed not run. Run `npm run db:seed` (idempotent) or `npm run db:reset` to restore fixtures.                                                            |
| `database is locked` during manual edits/tests                           | Stop the dev server before editing/resetting the SQLite file; integration tests use isolated temporary databases.                                                           |
| A manual E2E/checkout run behaves unexpectedly after experiments         | Stop dev, run `npm run db:reset`, restart, and use a fresh private browser window.                                                                                          |

## Story-to-Evidence Map

| Story                                                 | Priority | Manual walkthrough      | Automated evidence                                                                                                                                                                                     |
| ----------------------------------------------------- | -------- | ----------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ |
| US1 Catalogue browse/filter/search/sort               | P1       | §1                      | Unit tests for `filterAndSortProducts`; component tests for `CatalogueControls`; Playwright US1 + axe; Lighthouse `/catalogue`                                                                         |
| US2 Homepage hero/featured/collections                | P2       | §2                      | Repository/homepage render integration tests (including hidden sections when empty); Playwright homepage/collection links; Lighthouse `/`                                                              |
| US3 Product details and add to cart                   | P3       | §3                      | Unit tests for variant resolution/domain cart rules; component tests for `ProductGallery`, `VariantSelector`, `ProductPurchasePanel`; integration `addToCart`; Playwright US3; Lighthouse product page |
| US4 Cart management                                   | P4       | §4                      | Unit pricing/totals tests; integration `changeCartLineQuantity`, `removeCartLine`, invalid-line flags; component `QuantityControl` tests; Playwright US4                                               |
| US5 Checkout and order confirmation                   | P5       | §5                      | Unit checkout schema; integration `placeOrder` (validation, replay, rollback, rate limit, immutability); component `CheckoutForm`; Playwright US5 + axe; Lighthouse `/checkout`                        |
| US6 Help & Policies                                   | P6       | §6                      | Render test for Help page content from settings (fee/COD consistency); Playwright footer navigation; axe `/help`                                                                                       |
| Cross-cutting UI/accessibility/responsive/performance | All      | Accessibility checklist | Playwright viewport/touch-target/keyboard checks at 320–1440 px; axe WCAG 2.2 AA; Lighthouse CI budgets; manual checklist                                                                              |
| SC-001 and SC-012 usability outcomes                  | —        | Usability validation    | Documented sessions with at least five first-time shoppers; results in `docs/usability-evidence.md`                                                                                                    |
