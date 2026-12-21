# Route Contracts: Fashion Store MVP

**Feature**: [spec.md](../spec.md) | **Plan**: [plan.md](../plan.md) | **Date**: 2026-12-20

This contract defines every customer-facing route, its inputs, rendered states, and response
behaviour. All routes are part of one Next.js App Router application and share the storefront
shell described below.

## Conventions

- **Rendering**: Server Components by default; pages read the database and the cart cookie on
  every request (storefront HTML is not shared across shoppers because the header shows the
  shopper's cart count). No page depends on client-side data fetching for initial content.
- **Trailing slashes**: none; paths are lower-case. Unknown paths render the global not-found
  state (HTTP 404).
- **Head metadata**: every page sets a unique `<title>` in the pattern `Page name | Store name`
  (homepage: `Store name | Modern fashion, delivered`), a meta description, and `lang="en"`.
  `/cart`, `/checkout`, and `/order-confirmation/*` set `robots: noindex, nofollow`.
- **Landmarks**: every page renders a skip link as the first focusable element
  (`Skip to main content` → `#main`), `<header>`, `<nav aria-label="Primary">`, `<main
id="main" tabIndex={-1}>`, and `<footer>`. Exactly one visible `<h1>` per page. Page titles and
  headings use the store name from `store_settings`.
- **Dynamic**: `export const dynamic = 'force-dynamic'` on routes whose output depends on the
  cart cookie; catalogue/product routes may remain dynamic for simplicity and freshness.
- **Errors**: route-level `error.tsx` and `not-found.tsx` render plain-language messages with
  links to the catalogue/homepage and no stack traces, error codes, or technical terms (FR-006).

## Cart Cookie Contract

| Property   | Value                                                                                                                                                                         |
| ---------- | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Name       | `fs_cart_id`                                                                                                                                                                  |
| Value      | UUID v4 generated with `crypto.randomUUID()`; opaque, no personal data                                                                                                        |
| Attributes | `HttpOnly; Path=/; SameSite=Lax; Max-Age=2592000` (30 days); `Secure` when `CART_COOKIE_SECURE` is true (default in production; local HTTP development may set it to `false`) |
| Set when   | First successful cart mutation creates a cart (add to cart)                                                                                                                   |
| Refreshed  | `Max-Age` is refreshed when an existing cart is read or mutated, matching `last_activity_at`                                                                                  |
| Cleared    | Last line removed, successful order placement, or cart not found for a stale cookie                                                                                           |
| Server use | Read in Server Components and Server Actions via `cookies()`; every cart lookup validates it is a UUID and that the row exists                                                |

A missing, malformed, or stale cookie is treated as an empty cart. Cart IDs are never accepted
from query strings or form fields.

## Shared Storefront Shell

Rendered by the root layout on every route.

- **Header** (`<header>`):
  - Store name/wordmark link to `/`.
  - Desktop primary navigation (`<nav aria-label="Primary">`) listing every active category, each
    linking to `/catalogue?category=<slug>`, plus an "All Products" link to `/catalogue`
    (visible on tablet/desktop; on mobile it is inside the menu).
  - **Search**: a `<form method="get" action="/catalogue" role="search">` with a visible label
    (visually hidden on small screens but accessible), an input named `q`, and a submit button.
    Submitting opens `/catalogue?q=<term>`. Present on all viewports at ≥360 px; at 320 px it
    sits on its own row so nothing overflows.
  - **Cart link** to `/cart` showing a bag icon, the word "Cart", and the total unit count. The
    count is always present in the accessible name: "Cart, 3 items" (singular "1 item", zero
    "0 items"). Count is computed on the server on every render. A polite live region announces
    updates triggered by client-side cart actions.
  - **Mobile/tablet menu**: below the `lg` breakpoint (1024 px), category navigation collapses
    into a disclosure (`<details>` with `<summary>` "Menu" or a button with `aria-expanded` and
    `aria-controls`), operable by keyboard and touch, with 44 × 44 px minimum target. Search and
    cart remain reachable without opening the menu. The menu has no focus trap and closes on
    navigation.
- **Footer** (`<footer>`): link to Help & Policies (`/help`), homepage (`/`), and catalogue
  (`/catalogue`), plus a short store description and "Cash on Delivery" note.
- **Visual system**: all chrome uses shared tokens and components (see
  [ui-contracts.md](./ui-contracts.md)); no page-specific header or footer.

Trace: FR-001 to FR-005, FR-052 to FR-062.

## `GET /` — Homepage

**Purpose**: Promotional entry point leading to the catalogue, featured products, collections,
and categories (US2, FR-007 to FR-011).

**Inputs**: none (cart cookie only for the header).

**Sections, in order**:

1. **Hero**: `<section aria-labelledby="hero-heading">` with `hero_eyebrow` (if present),
   `hero_headline` as `<h1>`, `hero_body`, promotional image (`next/image`, `priority`,
   `fetchPriority="high"`, responsive sizes, alt from settings, fixed aspect ratio to protect
   CLS), and a primary link button using `hero_cta_label`/`hero_cta_href` (default `/catalogue`),
   plus a secondary "Browse All Products" link to `/catalogue`.
2. **Categories**: "Shop by Category" section (`<h2>`) listing every active category as a link
   card to `/catalogue?category=<slug>`, ordered by `display_order, name`; hidden when there are
   no active categories.
3. **Featured Products**: "Featured Products" section (`<h2>`) showing up to 8 products with
   `is_featured = 1`, ordered by `display_order, name`, as `ProductCard`s (image, name, formatted
   price, category, Out of Stock label when all variants have zero stock, link to
   `/products/<slug>`). Section is omitted entirely when no featured products exist (FR-008,
   FR-011). A "View All Products" link follows the grid.
4. **Latest Collections**: "Latest Collections" section (`<h2>`) showing up to 3 collections
   ordered by `created_at DESC, id DESC`, each with preview image, name, and a link to
   `/catalogue?collection=<slug>`. Omitted when no collections exist (FR-009).
5. No product-dependent section renders empty placeholder boxes when the catalogue has no
   products; hero and global navigation remain usable (FR-011).

**Empty states**: if the catalogue is empty, categories, featured products, and collections are
hidden (collections with no products are inactive and also hidden on the homepage).

**Metadata**: title/description from `store_settings`.

Trace: FR-005, FR-007 to FR-011, FR-061, FR-062, SC-002, SC-008.

## `GET /catalogue` — Product Catalogue

**Purpose**: Browse, filter, search, and sort products (US1, FR-012 to FR-021).

**Query parameters**:

| Param        | Format                                       | Default                 | Behaviour                                                                                                                                                                |
| ------------ | -------------------------------------------- | ----------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------ |
| `category`   | Category slug                                | absent (all categories) | Exact slug match. Unknown slug yields zero results and remains shown as an active filter chip so the shopper can clear it.                                               |
| `collection` | Collection slug                              | absent (full catalogue) | Restricts the scope to that collection's products. Unknown slug yields zero results. When present, the collection's name is displayed as the page's context label.       |
| `q`          | Free text                                    | absent/empty            | Trimmed, lower-cased, matched as a literal substring of product name (case-insensitive, spaces and special characters literal). Empty/whitespace-only treated as absent. |
| `sort`       | `recommended` \| `price-asc` \| `price-desc` | `recommended`           | Any other value falls back to `recommended` without error.                                                                                                               |

- **Combination**: category, collection scope, search, and sort all apply together (FR-017).
- **Normalization**: parameter arrays take the first value; parameters are decoded by the
  framework; `q` is trimmed for display and matching; unknown values never cause an error page.
- **Ordering rules**:
  - `recommended`: `display_order ASC`, then `name` A–Z (case-insensitive).
  - `price-asc`: `price_minor ASC`, then `name` A–Z.
  - `price-desc`: `price_minor DESC`, then `name` A–Z.
- **Result computation**: server loads the catalogue summaries (one query, including category,
  main image, price, and stock summary) and calls the pure
  `filterAndSortProducts(catalogue, criteria)` function. The same result drives the count, grid,
  and active-filter chips.

**Page structure**:

1. `<h1>`: "Shop All Products" normally; when scoped to a collection, `Collection: <name>` (or
   the collection name as h1 with supporting description). Unknown collection still shows the
   generic catalogue heading plus an "Unknown collection" active chip.
2. **Filter bar** (`<form method="get" action="/catalogue">`, `role="search"` not duplicated;
   labelled "Filter and sort products"):
   - **Search**: labelled text input `name="q"`, `type="search"`, `defaultValue` = trimmed `q`,
     submit button ("Search"). Enter submits.
   - **Category**: labelled `<select name="category">` with "All categories" plus every active
     category (active category means at least one product); selected option mirrors `category`
     when it matches an active category. If the active `category` slug is unknown, a disabled
     option "Unknown category" stays selected so the UI reflects the URL.
   - **Collection** (only when in a collection view or when another collection filter is active):
     a labelled `<select name="collection">` containing "All products" (empty value) and every
     collection, or a hidden input preserving `collection` plus a visible chip in collection
     view. Submit applies changes.
   - **Sort**: labelled `<select name="sort">` with three options: "Recommended" (`recommended`),
     "Price: Low to High" (`price-asc`), "Price: High to Low" (`price-desc`).
   - A visible "Apply" submit button (always present for no-JS). A small client enhancement may
     auto-submit on select change and show a pending indicator; with JavaScript disabled the
     Apply button produces identical results.
   - Changing category/search/sort preserves the other active criteria through hidden inputs or
     submitted fields.
3. **Results summary** (`aria-live="polite"` region, always mounted): "<N> products" / "1
   product" (or "0 products"); `aria-describedby` not required. Active filter chips:
   - Search chip: `Search: "<q>"` with link removing `q` and preserving other criteria.
   - Category chip: `Category: <name>` with link removing `category`.
   - Collection chip: `Collection: <name>` with link removing `collection`.
   - "Clear all" link shown whenever any of `q`, `category`, or `collection` is active; it links
     to `/catalogue` (full catalogue, default sort). Individual chips have accessible names such
     as "Remove category filter Women".
4. **Product grid**: `<ul>` (or list with role list) of `ProductCard`s; each card links to
   `/products/<slug>` and shows main image (aspect-ratio 4:5, `sizes` matching the grid), name,
   formatted price, category name, and a text "Out of Stock" label when every variant has zero
   stock. Out-of-stock products remain in results (FR-021). Grid columns: 1 below 480 px, 2 at
   ≥480 px (`xs`), 3 at ≥768 px (`md`), 4 at ≥1024 px (`lg`), using mobile-first grid tokens with
   no horizontal overflow at 320 px.
5. **States**:
   - **No results**: when filters/search match nothing, the result summary shows "0 products" and
     a `NoResults` panel with heading "No products found" and body "No products match your search
     and filters.", plus a "Clear search and filters" link to `/catalogue` (FR-020).
   - **Empty catalogue**: when the store has no products at all, a friendly message explains
     that products will appear soon and links to `/` (FR-011).
   - **Load failure**: route error boundary offers "Try again" and a link to `/`.

**Metadata**: title "Shop All Products" or the collection name when in a collection view;
description from category/collection when available, otherwise a generic catalogue description.

**URL examples**:

- `/catalogue`
- `/catalogue?category=women`
- `/catalogue?collection=new-season-essentials`
- `/catalogue?category=men&collection=weekend-edit&q=shirt&sort=price-asc`

Trace: FR-012 to FR-021, FR-052 to FR-054, FR-057, FR-058, FR-061, SC-002, SC-003, SC-006,
SC-007, SC-008, SC-012.

## `GET /products/[slug]` — Product Details

**Purpose**: Inspect a product, choose a size and colour, and add it to the cart (US3, FR-022 to
FR-029).

**Inputs**: `slug` path segment. Unknown slugs call `notFound()`.

**Page structure** (two columns at `lg`, stacked below):

1. **Breadcrumb**: `<nav aria-label="Breadcrumb">` with links Home / Catalogue (`/catalogue`) /
   category (`/catalogue?category=<slug>`) / current product name (text, not a link).
2. **Gallery**: main image region in a fixed 4:5 aspect-ratio box (no layout shift) showing the
   currently selected image with its alt text; below it a horizontal list of thumbnail buttons
   (minimum 44 × 44 px targets, `aria-pressed` or `aria-current` marking the selected image,
   thumbnail image alt text; buttons have accessible names like "Show image 2 of 4: <alt>").
   Clicking/activating a thumbnail swaps the main image client-side without navigation. If a
   product has one image, no thumbnail strip is shown. Broken images keep their reserved box and
   show alt text/neutral background (Edge Cases).
3. **Details**:
   - `<h1>` product name (category link/kicker above or beside it, e.g. "Women").
   - Formatted price.
   - Description paragraphs (long text wraps anywhere with `overflow-wrap: anywhere`).
   - **Purchase panel** (`ProductPurchasePanel`, client component wrapped in a `<form>` using
     the `addToCart` Server Action):
     - Size selector: fieldset with legend "Size"; radio inputs (visually styled as buttons,
       at least 44 × 44 px) for each distinct size, with option state shown by text and
       styling. If the product has only one size, it is preselected automatically. If it has
       several, nothing is preselected until the shopper chooses.
     - Colour selector: fieldset with legend "Colour"; same radio pattern. Single colour is
       preselected automatically.
     - Combination availability: choosing a size marks colours with zero stock for that size as
       disabled (and vice versa) with a visible "(Out of stock)" text label/`aria-disabled`
       explanation; unavailable combinations cannot be selected or submitted (FR-024). A small
       status line says "Select a size" / "Select a colour" until each required dimension is
       chosen, and "In stock" or "Only N left" once a combination is selected. When all variants
       have zero stock, none are selectable beyond the initial label.
     - Primary submit button: "Add to Cart" (dominant action), disabled when every variant is out
       of stock (FR-028) and showing pending text/indicator while the action runs. When required
       selections are missing, activating submits and the server/action returns a plain-language
       message listing what still needs choosing (client validation mirrors it and focuses the
       first missing fieldset).
     - Success feedback: a visible status block (announced politely) "Added to cart." with a link
       to `/cart`; the header cart count updates immediately via the Server Action revalidate +
       live-region announcement (FR-026, FR-058). Stock-limit outcomes show "You've reached the
       available stock for this item." without incrementing.
     - Unavailable/out-of-stock messages from the action are announced with `role="alert"`.
   - **Delivery and returns summary** below the purchase panel: `delivery_summary` and
     `returns_summary` from `store_settings`, each as a short labelled block, plus a link to
     `/help` for full Help & Policies (Constitution I).
4. **Out-of-stock state**: when every variant has `stock = 0`, the purchase panel shows a visible
   "Out of Stock" status and the "Add to Cart" button is disabled with `aria-disabled`/
   `disabled`; size and colour options may remain visible as disabled choices or be hidden, but
   no add can be submitted.
5. **Not found**: unknown slug renders the route `not-found.tsx`: heading "Product not found",
   text "We couldn't find that product. It may no longer be available.", and a link button
   "Back to Catalogue" (`/catalogue`). HTTP status 404.

**Metadata**: product name + store name; description from the product description; Open Graph
title/image optional (local only).

Trace: FR-022 to FR-029, FR-052 to FR-058, FR-061, FR-062, SC-002, SC-006, SC-007, SC-008.

### `GET /cart` — Cart

**Purpose**: Review and change the cart before checkout (US4, FR-030 to FR-039).

**Inputs**: cart cookie; optional `checkout=blocked` query flag (set only by the checkout gate
redirect). No other query parameters are used.

**Page structure**:

1. `<h1>` "Your Cart". A "Continue shopping" link to `/catalogue`.
2. **Blocked notice** (when `checkout=blocked` is present and the cart is empty or has invalid
   lines): a visible notice with `role="alert"` explaining in plain language either "Your cart is
   empty. Add a product before checking out." or "Some items in your cart need attention before
   you can check out. Review the highlighted items below." No error code is shown.
3. **Empty state** (cart missing, empty, or all lines removed): friendly `EmptyState` with text
   "Your cart is empty." / "Browse our collection and add something you love." and a primary
   link "Browse Products" to `/catalogue`. No totals summary and no checkout control (FR-037).
4. **Line list** (when at least one line exists): an ordered list of `CartLineItem` rows. Each
   row shows:
   - Product image (fixed aspect-ratio thumbnail, alt text from the image record) and product
     name linking to `/products/<slug>`.
   - Selected size and colour as labelled text values ("Size: M", "Colour: Navy").
   - Unit price (current catalogue price, formatted) and line total (`unit price × quantity`).
   - **Quantity control**: a group labelled "Quantity for <product name>, <colour>, <size>" with
     a "Decrease quantity" submit button, the current quantity read out as text ("Quantity: 2 of
     5 available" or "Quantity: 2"), and an "Increase quantity" submit button. All controls are at
     least 44 × 44 px and have accessible names that include the item context. "Decrease" is
     `disabled` at quantity 1. "Increase" stays available at current stock so that activating it
     triggers the stock-limit feedback: the quantity remains at the maximum and a message "Only
     N of this item are available." is shown and announced.
   - **Remove** button, a separate control with accessible name "Remove <product name>, <colour>,
     <size> from cart".
   - **Invalid-line flag** (FR-038): a line whose variant is missing or has `stock = 0` shows a
     visible text badge "No longer available" plus icon, and the row is excluded from payable
     totals; the line whose `quantity > stock` shows "Only N left in stock" plus icon and is also
     excluded; the shopper may decrease it to N (or remove it) to make it valid. Flagged rows use
     a tinted surface, border, icon, and text — never colour alone. "Decrease" is disabled when
     the line cannot be reduced usefully (for example `stock = 0`); "Remove" is always enabled.
   - Quantity mutations submit to the cart Server Actions; while pending, the affected
     row/controls show a busy state and are disabled to prevent double submission. Success
     re-renders the row, totals, header count, and a polite live-region announcement.
5. **Cart summary** (`<aside aria-labelledby="cart-summary-heading">` when valid lines exist; or a
   summary card below the lines on mobile):
   - Itemized totals: **Subtotal** (sum of valid line totals), **Delivery** (flat fee when at
     least one valid line exists; otherwise `0.00`), and **Total** (subtotal + delivery) (FR-034).
   - When any line is invalid: a note "Unavailable items are not included in your total." and the
     totals reflect valid lines only. When there are no valid lines, all three figures show
     `0.00`.
   - Payment note: "Payment method: Cash on Delivery".
   - **Checkout control**: when the cart is non-empty and every line is valid, a primary link
     button "Proceed to Checkout" to `/checkout`. When any line is invalid, the control is
     rendered as a disabled button (`aria-disabled="true"`/`disabled`, not a link) with
     `aria-describedby` pointing to the explanation "Remove or adjust highlighted items to
     continue to checkout." No checkout request is possible from the disabled control (FR-038,
     FR-040).

**Persistence**: cart contents come from the server-side cart, so navigating away and refreshing
restores the same items, quantities, and header count on the same browser/device (FR-036). Prices
and availability are always re-read from the catalogue, so price or stock changes are reflected
on the next render (Edge Cases).

**Empty-state precedence**: if the last line is removed, the row list and summary disappear and
the empty state appears; the cart row is deleted and the cookie is cleared (FR-039).

**Metadata**: title "Your Cart", robots `noindex, nofollow`.

Trace: FR-001, FR-005, FR-006, FR-030 to FR-040, FR-052 to FR-058, FR-061, SC-004, SC-006, SC-007,
SC-010.

### `GET /checkout` — Checkout

**Purpose**: Collect customer and delivery details and place a Cash on Delivery order (US5,
FR-040 to FR-049).

**Inputs**: cart cookie; no query parameters.

**Gate** (server-side, before rendering the form):

- If the cart is missing/empty, or any line is invalid (variant missing, stock 0, or quantity >
  stock), redirect to `/cart?checkout=blocked` (3xx redirect; HTTP 307 from Next.js `redirect()`
  for this GET). No form is rendered and no order can be submitted (FR-040).
- Otherwise render checkout with the cart's current `checkout_token` in a hidden input.

**Page structure** (two columns at `lg`: form first in DOM, summary second; stacked on mobile):

1. `<h1>` "Checkout". A "Back to Cart" link to `/cart`.
2. **Validation error summary** (only after a failed submission): a bordered box at the top of
   the form with heading "There is a problem with your details", `role="alert"`, `tabIndex={-1}`,
   and an unordered list of links to each invalid field using the field's exact error text. It is
   announced to assistive technology and each link focuses the corresponding field when
   activated. Focus is then moved to the first invalid field (FR-043).
3. **Order-level alert** (only after an action failure other than field validation, such as
   insufficient stock or rate limiting): a visible alert with `role="alert"`, plain-language
   message naming the affected item(s) when applicable, and a next step link (for example
   "Review your cart" → `/cart`). The form entries remain populated and the cart is unchanged
   (FR-047).
4. **Checkout form** (`<form>` using the `placeOrder` Server Action, `noValidate` so custom
   messages are announced consistently):
   - **Contact details** fieldset/legend with:
     - **Full Name**: `<label for="fullName">Full Name</label>`, `input type="text"
name="fullName" autoComplete="name" maxLength={100} required`, `aria-describedby` connects
       any hint and error.
     - **Email**: `type="email" name="email" autoComplete="email" inputMode="email"
maxLength={254} required`.
     - **Phone**: `type="tel" name="phone" autoComplete="tel" inputMode="tel" required`,
       hint "7 to 15 digits. Spaces, hyphens, brackets, and a leading + are allowed."
   - **Delivery address** fieldset/legend:
     - **Delivery Address**: `<label for="deliveryAddress">Delivery Address</label>`, `<textarea
name="deliveryAddress" autoComplete="street-address" rows={4} maxLength={500} required>`,
       hint "Include your street, city, and postal code."
   - Every invalid field gets `aria-invalid="true"` and a visible inline error paragraph with a
     unique `id` referenced by `aria-describedby`; errors use text plus an icon, not colour alone.
   - Hidden `<input type="hidden" name="checkoutToken" value={cart.checkoutToken} />`.
   - **Payment method section**: heading "Payment", with a single selected option "Cash on
     Delivery" and plain-language text "Pay in cash when your order is delivered." No card
     number, expiry, CVC, bank, or wallet fields exist anywhere in the markup (FR-041).
   - **Place Order** submit button (primary, full-width on mobile): disabled while the
     submission is pending with a visible progress indicator and text "Placing order…";
     `aria-busy` on the form. Double activations are blocked client-side and made harmless
     server-side by the checkout token (FR-045). If an action takes longer than 100 ms the
     pending state is visible, and the outcome is announced via a live region on failure.
5. **Order summary** (`<section aria-labelledby="order-summary-heading">` with heading "Order
   Summary"): itemized list of current cart lines, each with name, size, colour, quantity, unit
   price, and line total; then Subtotal, Delivery (flat fee), Total ("Total to pay in cash on
   delivery"), and the payment method "Cash on Delivery" (FR-041). All amounts are computed
   server-side from current catalogue prices and store settings. On mobile the summary sits after
   the form (or before the submit button when space allows) without duplicating content in the
   accessibility tree.

**Submission outcomes** (`placeOrder` contract in [server-actions.md](./server-actions.md)):

| Outcome                                      | Response / UI                                                                                                                                                                       |
| -------------------------------------------- | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Success                                      | `303` redirect to `/order-confirmation/<reference>`; cart cookie cleared                                                                                                            |
| Field validation failure                     | Re-render checkout with entered values preserved, inline errors + focused error summary/first invalid field; no order, no stock change                                              |
| Stale/missing checkout token or cart changed | Alert "Your checkout has expired. Return to your cart to try again." with link to `/cart`; no order                                                                                 |
| Stock/availability failure                   | Alert naming affected item(s) and next step; cart and form entries preserved; no order, no partial stock change                                                                     |
| Rate limited                                 | Alert "Please wait a few minutes before trying again."; form preserved; no order                                                                                                    |
| Unexpected server error                      | Friendly error alert "Something went wrong and your order was not placed. Your cart and details are safe." with retry guidance; no technical detail; logged server-side without PII |

**Metadata**: title "Checkout", robots `noindex, nofollow`.

Trace: FR-040 to FR-049, FR-052 to FR-060, SC-004, SC-005, SC-006, SC-007, SC-009, SC-010.

### `GET /order-confirmation/[reference]` — Order Confirmation

**Purpose**: Show the durable on-screen confirmation for a placed order (US5, FR-046, FR-048).

**Inputs**: `reference` path segment, normalized to upper case and validated against
`^FS-[0-9A-HJKMNP-TV-Z]{10}$`. No cart cookie is required. Unknown or malformed references call
`notFound()` and render the route `not-found.tsx` with heading "Order not found", text "We
couldn't find an order with that reference. Check the link from your order confirmation, or
continue shopping.", and a link to `/catalogue`. HTTP 404.

**Page structure**:

1. `<h1>` "Thank you for your order" with a short confirmation sentence and the order reference
   displayed prominently as `Order reference: FS-XXXXXXXXXX` (selectable text, monospace token).
2. **Placed summary** (definition list): order date/time formatted with the store locale (for
   example "20 December 2026"), status "Placed", and payment method "Cash on Delivery".
3. **Cash on Delivery statement**: a clearly visible highlighted panel: "Pay in cash when your
   order is delivered. Please have <Total> ready for the courier." Total formatted from the order
   snapshot.
4. **Items** (ordered list): each item shows product name, size, colour, quantity, unit price,
   and line total from `order_items` (purchase-time snapshots only).
5. **Totals** (definition list): Subtotal, Delivery, Total, using stored order amounts and
   `orders.currency_code`.
6. **Customer and delivery details** (address block): customer name, email, phone, and delivery
   address (preserving line breaks), all from the order snapshot.
7. **Next steps / links**: plain-language note that the store will use these details to deliver
   the order, link "Continue Shopping" to `/catalogue`, link "Help & Policies" to `/help`.

**Durability and refresh**: the page reads only from `orders`/`order_items` by reference, so
refreshing, revisiting with the browser back button, or reopening the same URL always shows the
same order details even after the cart cookie is cleared or catalogue data changes (FR-045,
FR-048). It never creates, modifies, or re-submits an order.

**Metadata**: title "Order Confirmed", robots `noindex, nofollow`.

Trace: FR-045, FR-046, FR-048, FR-052 to FR-058, FR-061, SC-005, SC-006, SC-007.

### `GET /help` — Help & Policies

**Purpose**: Plain-language delivery, returns, privacy, and contact information (US6, FR-050,
FR-051).

**Inputs**: none (standard storefront shell).

**Page structure**:

1. `<h1>` "Help & Policies" with a short introduction and a "Back to Catalogue" link to
   `/catalogue`.
2. Four `<section>` blocks, each with an `<h2>` and paragraphs from `store_settings`:
   - **Delivery**: starts with a dynamically rendered sentence built from current settings: "A
     flat delivery fee of <formatted delivery fee> applies to every order. Payment is Cash on
     Delivery (cash paid when your order arrives)." followed by `help_delivery` text.
   - **Returns**: `help_returns` text.
   - **Privacy**: `help_privacy` text explaining that checkout collects name, email, phone, and
     delivery address solely to fulfil the order, that no online payment details are collected,
     and how long data is kept.
   - **Contact**: `help_contact` text with the store's contact method (no external paid service).
3. Navigation back to shopping is available through the global header/footer and the
   "Back to Catalogue" link.

**Metadata**: title "Help & Policies".

Trace: US6, FR-001, FR-002, FR-050, FR-051, FR-061, SC-007.

### Global Not-Found and Error States

- `src/app/not-found.tsx`: `<h1>` "Page not found", plain-language explanation, links to `/` and
  `/catalogue`. Used for unmatched paths (HTTP 404).
- Route-specific `not-found.tsx` for product and order confirmation as described above.
- `src/app/error.tsx` (client error boundary): `<h1>` "Something went wrong", explanation "Your
  cart is safe. Please try again or go back to the catalogue.", a "Try again" button calling
  `reset()`, and a link to `/catalogue`. It never displays error messages, codes, or stack traces.
- Unknown server-side errors are logged with a short correlation ID and no PII; the shopper sees
  only the friendly boundary message.

Trace: FR-006, FR-029, FR-060, SC-010.

## Status and Redirect Summary

| Request                                            | Success                                     | Other outcomes                                                                                                                      |
| -------------------------------------------------- | ------------------------------------------- | ----------------------------------------------------------------------------------------------------------------------------------- |
| `GET /`                                            | 200                                         | —                                                                                                                                   |
| `GET /catalogue` (including unknown filter values) | 200 with zero or more results               | —                                                                                                                                   |
| `GET /products/<slug>`                             | 200                                         | 404 not-found page for unknown slug                                                                                                 |
| `GET /cart`                                        | 200                                         | Empty state or flagged rows; no error status                                                                                        |
| `GET /checkout`                                    | 200 when cart non-empty and all lines valid | 3xx redirect (307 from `redirect()`) to `/cart?checkout=blocked` otherwise                                                          |
| `POST` `placeOrder`                                | 303 to `/order-confirmation/<reference>`    | Re-rendered checkout state (HTTP 200 with action state) for validation, stock, token, or rate-limit failures; never a partial order |
| `GET /order-confirmation/<reference>`              | 200                                         | 404 for unknown/malformed reference                                                                                                 |
| `GET /help`                                        | 200                                         | —                                                                                                                                   |
| Unmatched path                                     | —                                           | 404 global not-found                                                                                                                |

## Security and Caching Headers

- All responses include: `Content-Security-Policy` (self-only scripts/styles/images/fonts/
  connections plus `data:` images, `frame-ancestors 'none'`, `base-uri 'self'`,
  `form-action 'self'`), `X-Content-Type-Options: nosniff`, `Referrer-Policy:
strict-origin-when-cross-origin`, `Permissions-Policy` disabling camera/microphone/geolocation,
  and in production `Strict-Transport-Security`.
- Storefront HTML responses are `Cache-Control: private, no-store` because they include the
  shopper's cart count. Static assets under `/_next/static` and `public/images` use content
  hashes/versioned filenames with long-lived immutable caching.
- Server Action requests are POSTs handled by Next.js with same-origin enforcement; mutations
  also require the cart cookie for cart-scoped operations. No action trusts client-provided
  prices, totals, stock, or status.
- Only the `fs_cart_id` cookie is set by the storefront; no analytics or third-party cookies.

## Route Traceability

| Route                             | Primary user story | Requirements                       | Success criteria               |
| --------------------------------- | ------------------ | ---------------------------------- | ------------------------------ |
| Shared shell                      | All                | FR-001 to FR-005, FR-052 to FR-062 | SC-002, SC-006, SC-007         |
| `/`                               | US2                | FR-007 to FR-011, FR-064, FR-065   | SC-002, SC-006, SC-008         |
| `/catalogue`                      | US1                | FR-012 to FR-021, FR-063, FR-065   | SC-002, SC-003, SC-006, SC-012 |
| `/products/[slug]`                | US3                | FR-022 to FR-029, FR-063, FR-065   | SC-002, SC-006, SC-008         |
| `/cart`                           | US4                | FR-030 to FR-039                   | SC-004, SC-006                 |
| `/checkout`                       | US5                | FR-040 to FR-049                   | SC-004, SC-005, SC-009, SC-010 |
| `/order-confirmation/[reference]` | US5                | FR-045, FR-046, FR-048             | SC-005, SC-007                 |
| `/help`                           | US6                | FR-050, FR-051                     | SC-007                         |
| Not-found / error                 | All                | FR-006, FR-029, FR-060             | SC-010                         |
