# Data Model: Fashion Store MVP

**Feature**: [spec.md](./spec.md) | **Plan**: [plan.md](./plan.md) | **Research**: [research.md](./research.md) | **Date**: 2026-12-20

## Overview

The store uses one **SQLite** database accessed only through Drizzle repositories
(`src/db/repositories/`). Schema is declared in `src/db/schema.ts`; Drizzle migrations live in
`drizzle/`. The model covers the seven key entities of the specification with twelve tables:
`store_settings`, `categories`, `collections`, `collection_products`, `products`,
`product_images`, `product_variants`, `carts`, `cart_lines`, `orders`, `order_items`, and
`rate_limit_counters`.

### Conventions

- **Identifiers**: catalogue tables and orders use `INTEGER PRIMARY KEY AUTOINCREMENT`. Carts use a
  random UUID text primary key (the value held in the `fs_cart_id` cookie). `checkout_token` and
  order references are opaque text. Slugs are URL-safe, lower-case, kebab-case, and unique.
- **Money**: all amounts are integer **minor units** (for example pence/cents). `currency_code` is
  an ISO 4217 code (for example `GBP`); formatting is done only in the view helper.
- **Timestamps**: ISO 8601 UTC strings (`YYYY-MM-DDTHH:MM:SS.sssZ`) written by the application,
  with defaults where noted. They are never displayed raw to shoppers.
- **Booleans**: stored as SQLite integers `0`/`1` with `CHECK (col IN (0, 1))`.
- **Text**: user-entered and catalogue text is stored trimmed; trimming happens at the write
  boundary. HTML is never stored or rendered as raw markup.
- **Enforced pragmas**: `foreign_keys = ON`, `journal_mode = WAL`, `busy_timeout = 5000`,
  `synchronous = NORMAL`.

### Relationship Overview

```text
categories 1 ──── * products * ──── * collections
                      │                  (collection_products: position)
                      ├── 1..* product_images      (position 0 = main image)
                      └── 1..* product_variants    (unique size + colour, stock >= 0)

store_settings (single row, id = 1)

carts 1 ──── * cart_lines * ──── 1 product_variants
  (cart deleted on order success or last removal; purged after 30 idle days)

orders 1 ──── 1..* order_items        (immutable snapshots; no FK to catalogue)
rate_limit_counters (fixed-window attempt counters; no PII)
```

## Tables

### 1. `store_settings`

Singleton row holding store-wide configuration and editable content (FR-051, FR-064). Seeded by
`db:seed`, updated in place; no admin UI.

| Column               | Type    | Constraints          | Notes                                                       |
| -------------------- | ------- | -------------------- | ----------------------------------------------------------- |
| `id`                 | INTEGER | PK, `CHECK (id = 1)` | Singleton guard                                             |
| `store_name`         | TEXT    | NOT NULL             | Header, titles, footer                                      |
| `currency_code`      | TEXT    | NOT NULL, length 3   | ISO 4217, e.g. `GBP`                                        |
| `currency_locale`    | TEXT    | NOT NULL             | `Intl.NumberFormat` locale, e.g. `en-GB`                    |
| `delivery_fee_minor` | INTEGER | NOT NULL, `>= 0`     | Flat fee applied to every valid order                       |
| `hero_eyebrow`       | TEXT    | NULL                 | Short kicker above hero headline                            |
| `hero_headline`      | TEXT    | NOT NULL             | Promotional headline                                        |
| `hero_body`          | TEXT    | NOT NULL             | Supporting promotional text                                 |
| `hero_image_path`    | TEXT    | NOT NULL             | Local path under `/images/`                                 |
| `hero_image_alt`     | TEXT    | NOT NULL             | Meaningful alternative text                                 |
| `hero_cta_label`     | TEXT    | NOT NULL             | Primary call-to-action label                                |
| `hero_cta_href`      | TEXT    | NOT NULL             | Internal storefront path (default `/catalogue`)             |
| `delivery_summary`   | TEXT    | NOT NULL             | Short delivery and payment summary shown on product details |
| `returns_summary`    | TEXT    | NOT NULL             | Short returns summary shown on product details              |
| `help_delivery`      | TEXT    | NOT NULL             | Plain-language Delivery section                             |
| `help_returns`       | TEXT    | NOT NULL             | Plain-language Returns section                              |
| `help_privacy`       | TEXT    | NOT NULL             | Plain-language Privacy section                              |
| `help_contact`       | TEXT    | NOT NULL             | Plain-language Contact section                              |
| `updated_at`         | TEXT    | NOT NULL             | ISO timestamp                                               |

**Notes**: `help_delivery` states the same flat fee and "Cash on Delivery" shown at checkout;
seed values must match. Paths beginning with `/` are internal; the CTA href is rendered as a
link without accepting arbitrary external URLs (validated to start with `/` and not `//`).

### 2. `categories`

Browsing groups. A category is **active** when it contains at least one product (derived, not
stored).

| Column          | Type    | Constraints         | Notes                           |
| --------------- | ------- | ------------------- | ------------------------------- |
| `id`            | INTEGER | PK AUTOINCREMENT    |                                 |
| `slug`          | TEXT    | NOT NULL, UNIQUE    | e.g. `women`                    |
| `name`          | TEXT    | NOT NULL            | Display name                    |
| `description`   | TEXT    | NULL                | Optional short description      |
| `display_order` | INTEGER | NOT NULL, default 0 | Order in navigation and filters |
| `created_at`    | TEXT    | NOT NULL            |                                 |
| `updated_at`    | TEXT    | NOT NULL            |                                 |

**Indexes**: `categories(slug)` unique; `categories(display_order, name)`.

### 3. `collections`

Curated, named product groupings. "Latest Collections" are the three newest by `created_at`
(tie-break `id` descending) (FR-009).

| Column               | Type    | Constraints      | Notes                        |
| -------------------- | ------- | ---------------- | ---------------------------- |
| `id`                 | INTEGER | PK AUTOINCREMENT |                              |
| `slug`               | TEXT    | NOT NULL, UNIQUE | e.g. `new-season-essentials` |
| `name`               | TEXT    | NOT NULL         | Display name                 |
| `description`        | TEXT    | NULL             | Optional short description   |
| `preview_image_path` | TEXT    | NOT NULL         | Local preview image          |
| `preview_image_alt`  | TEXT    | NOT NULL         | Meaningful alt text          |
| `created_at`         | TEXT    | NOT NULL         | Drives "latest" ordering     |
| `updated_at`         | TEXT    | NOT NULL         |                              |

**Indexes**: `collections(slug)` unique; `collections(created_at DESC, id DESC)`.

### 4. `collection_products`

Many-to-many membership with an ordering position inside each collection (a product may belong to
several collections; a collection has one or more products).

| Column          | Type    | Constraints                                       | Notes                         |
| --------------- | ------- | ------------------------------------------------- | ----------------------------- |
| `collection_id` | INTEGER | NOT NULL, FK → `collections.id` ON DELETE CASCADE |                               |
| `product_id`    | INTEGER | NOT NULL, FK → `products.id` ON DELETE CASCADE    |                               |
| `position`      | INTEGER | NOT NULL, default 0                               | Order within the collection   |
|                 |         | `PRIMARY KEY (collection_id, product_id)`         | Prevents duplicate membership |

**Indexes**: `collection_products(product_id)` for reverse lookups.

### 5. `products`

One shared product record used by the homepage, catalogue, product details, cart, and new orders
(FR-065). A product has exactly one category, one or more images, one or more variants, and a
featured flag. **Availability is derived**, never stored: a product is in stock when at least one
of its variants has `stock > 0`.

| Column          | Type    | Constraints                                          | Notes                                         |
| --------------- | ------- | ---------------------------------------------------- | --------------------------------------------- |
| `id`            | INTEGER | PK AUTOINCREMENT                                     |                                               |
| `slug`          | TEXT    | NOT NULL, UNIQUE                                     | URL segment for `/products/[slug]`            |
| `name`          | TEXT    | NOT NULL                                             | Display name; search target                   |
| `description`   | TEXT    | NOT NULL                                             | Full product description                      |
| `price_minor`   | INTEGER | NOT NULL, `CHECK (price_minor >= 0)`                 | Single price per product; integer minor units |
| `category_id`   | INTEGER | NOT NULL, FK → `categories.id` ON DELETE RESTRICT    | Exactly one category                          |
| `is_featured`   | INTEGER | NOT NULL, default 0, `CHECK (is_featured IN (0, 1))` | Homepage "Featured Products"                  |
| `display_order` | INTEGER | NOT NULL, default 0                                  | Order for the default "Recommended" sort      |
| `created_at`    | TEXT    | NOT NULL                                             |                                               |
| `updated_at`    | TEXT    | NOT NULL                                             |                                               |

**Indexes**: `products(slug)` unique; `products(category_id)`; `products(is_featured,
display_order, name)`; `products(display_order, name)`.

**Catalogue sort keys**: `recommended` = `display_order ASC, name COLLATE NOCASE ASC`;
`price-asc` / `price-desc` = `price_minor` direction with `name` A–Z tie-break (FR-016).
Search matches literal, case-insensitive substring of `name` after trimming (FR-015).

### 6. `product_images`

Ordered images for a product. Every product has at least one image; `position = 0` is the main
image shown on cards, in the cart, and as the initial product-detail image.

| Column       | Type    | Constraints                                    | Notes                                                   |
| ------------ | ------- | ---------------------------------------------- | ------------------------------------------------------- |
| `id`         | INTEGER | PK AUTOINCREMENT                               |                                                         |
| `product_id` | INTEGER | NOT NULL, FK → `products.id` ON DELETE CASCADE |                                                         |
| `path`       | TEXT    | NOT NULL                                       | Local path, e.g. `/images/products/...webp`             |
| `alt_text`   | TEXT    | NOT NULL                                       | Meaningful alternative text describing the product/view |
| `width`      | INTEGER | NOT NULL, `> 0`                                | Intrinsic width for layout stability                    |
| `height`     | INTEGER | NOT NULL, `> 0`                                | Intrinsic height for layout stability                   |
| `position`   | INTEGER | NOT NULL, default 0                            | Gallery order; 0 is main                                |
|              |         | `UNIQUE (product_id, position)`                | Deterministic ordering                                  |

**Indexes**: `product_images(product_id, position)`. At least one row per product is enforced by
application validation and seed tests (SQLite cannot express a cross-row count constraint).

### 7. `product_variants`

A purchasable size-and-colour combination with whole-unit stock (Key Entity: Product Variant).
Size and colour are unique together within a product. A variant is in stock when `stock > 0`.

| Column       | Type    | Constraints                                    | Notes                                                 |
| ------------ | ------- | ---------------------------------------------- | ----------------------------------------------------- |
| `id`         | INTEGER | PK AUTOINCREMENT                               | Passed to cart actions as `variantId`                 |
| `product_id` | INTEGER | NOT NULL, FK → `products.id` ON DELETE CASCADE |                                                       |
| `size`       | TEXT    | NOT NULL                                       | Display label, e.g. `S`, `M`, `L`, `One Size`, `UK 8` |
| `colour`     | TEXT    | NOT NULL                                       | Display label, e.g. `Ecru`, `Navy`                    |
| `stock`      | INTEGER | NOT NULL, default 0, `CHECK (stock >= 0)`      | Never negative                                        |
| `created_at` | TEXT    | NOT NULL                                       |                                                       |
| `updated_at` | TEXT    | NOT NULL                                       |                                                       |

**Indexes**: `product_variants(product_id)`; unique index on `(product_id, size, colour)`.
Available sizes and colours for a product are derived from its variant rows; a "combination" is
unavailable when its row has `stock = 0` or does not exist. Stock changes are written only by the
order-placement transaction.

### 8. `carts`

A guest shopper's temporary cart on one device. The row ID is the opaque token placed in the
`fs_cart_id` cookie (`HttpOnly`, `SameSite=Lax`, `Secure` in production, 30-day `Max-Age`,
`Path=/`). A cart row is created lazily on the first add-to-cart mutation.

| Column             | Type | Constraints      | Notes                                                         |
| ------------------ | ---- | ---------------- | ------------------------------------------------------------- |
| `id`               | TEXT | PK               | UUID v4 generated server-side; cookie value                   |
| `checkout_token`   | TEXT | NOT NULL, UNIQUE | UUID v4 rendered as hidden field on checkout; idempotency key |
| `created_at`       | TEXT | NOT NULL         |                                                               |
| `last_activity_at` | TEXT | NOT NULL         | Updated on every cart read/mutation; drives 30-day cleanup    |
| `updated_at`       | TEXT | NOT NULL         |                                                               |

**Indexes**: `carts(checkout_token)` unique; `carts(last_activity_at)` for cleanup.

**Lifecycle**:

- Created on first `addToCart` when no valid cart cookie exists. A cookie that references a
  missing cart is treated as no cart (a fresh ID is issued on the next add).
- Removed when its last line is removed (the cookie is expired/cleared).
- Removed on successful order placement (the cookie is cleared). The placed order keeps the
  `checkout_token` and source cart ID, so a retried request still resolves to that order.
- Purged, with its lines, after 30 days without activity.
- No prices or totals are stored: every render derives them from current catalogue data and
  `store_settings`.

### 9. `cart_lines`

One row per variant in a cart. Adding the same variant merges by incrementing `quantity`; a
different size or colour creates a separate row (FR-033).

| Column       | Type    | Constraints                                             | Notes                           |
| ------------ | ------- | ------------------------------------------------------- | ------------------------------- |
| `cart_id`    | TEXT    | NOT NULL, FK → `carts.id` ON DELETE CASCADE             |                                 |
| `variant_id` | INTEGER | NOT NULL, FK → `product_variants.id` ON DELETE RESTRICT |                                 |
| `quantity`   | INTEGER | NOT NULL, `CHECK (quantity >= 1)`                       | Whole units                     |
| `created_at` | TEXT    | NOT NULL                                                |                                 |
| `updated_at` | TEXT    | NOT NULL                                                |                                 |
|              |         | `PRIMARY KEY (cart_id, variant_id)`                     | Merge key for identical variant |

**Indexes**: `cart_lines(cart_id)`; `cart_lines(variant_id)`.

**Invariants** (enforced in domain/service logic inside a transaction):

- `1 <= quantity <= product_variants.stock` at the moment of mutation. When stock is lower than
  the requested quantity, the new quantity is clamped to the current stock with no error if the
  requested amount equals stock; an add or increment beyond stock leaves the quantity unchanged
  and returns a stock-limit message (FR-027, FR-032).
- Decrement is never performed below quantity 1 through the quantity control; removal is a
  separate action (FR-031).
- A line is **valid** when its variant exists, its product exists, and `quantity <= stock`.
  Invalid lines are flagged for display, excluded from payable totals, and block checkout
  (FR-038).
- Line totals and cart totals are computed in memory at read time. Price changes are reflected
  immediately; no price snapshot is stored in `cart_lines`.

### 10. `orders`

A confirmed purchase placed through checkout. Orders are immutable with respect to later
catalogue changes because every display value is captured in the order and `order_items`
snapshots (FR-048). Guest checkout only; there is no customer-account table (FR-049).

| Column               | Type    | Constraints                                                                           | Notes                                                                     |
| -------------------- | ------- | ------------------------------------------------------------------------------------- | ------------------------------------------------------------------------- |
| `id`                 | INTEGER | PK AUTOINCREMENT                                                                      | Internal ID; never exposed in URLs                                        |
| `reference`          | TEXT    | NOT NULL, UNIQUE                                                                      | `FS-` + 10 Crockford Base32 chars (e.g. `FS-7K2M9QX4TA`)                  |
| `checkout_token`     | TEXT    | NOT NULL, UNIQUE                                                                      | Idempotency key copied from `carts.checkout_token`                        |
| `source_cart_id`     | TEXT    | NOT NULL                                                                              | The cart UUID at placement; no FK so cart cleanup cannot affect the order |
| `status`             | TEXT    | NOT NULL, default `'Placed'`, `CHECK (status IN ('Placed'))`                          | MVP has one status; check can widen later                                 |
| `customer_name`      | TEXT    | NOT NULL                                                                              | Trimmed, 1–100 chars                                                      |
| `email`              | TEXT    | NOT NULL                                                                              | Trimmed, valid email, ≤ 254 chars                                         |
| `phone`              | TEXT    | NOT NULL                                                                              | Trimmed, 7–15 digits, allowed punctuation, one leading `+`                |
| `delivery_address`   | TEXT    | NOT NULL                                                                              | Trimmed, 1–500 chars (newlines preserved)                                 |
| `subtotal_minor`     | INTEGER | NOT NULL, `CHECK (subtotal_minor >= 0)`                                               | Sum of item line totals                                                   |
| `delivery_fee_minor` | INTEGER | NOT NULL, `CHECK (delivery_fee_minor >= 0)`                                           | Snapshot of flat fee at placement                                         |
| `total_minor`        | INTEGER | NOT NULL, `CHECK (total_minor = subtotal_minor + delivery_fee_minor)`                 |                                                                           |
| `payment_method`     | TEXT    | NOT NULL, default `'Cash on Delivery'`, `CHECK (payment_method = 'Cash on Delivery')` | Only supported method                                                     |
| `currency_code`      | TEXT    | NOT NULL, length 3                                                                    | Snapshot of store currency for historical display                         |
| `created_at`         | TEXT    | NOT NULL                                                                              | Placement timestamp                                                       |

**Indexes**: `orders(reference)` unique; `orders(checkout_token)` unique; `orders(created_at)`.

**Reference generation** (R-09): `FS-` plus 10 characters from `0123456789ABCDEFGHJKMNPQRSTVWXYZ`
(Crockford Base32) encoding 64 random bits from `crypto.randomBytes(8)`. The generator retries
up to 5 times on a unique-constraint collision. Route lookups normalize the path parameter to
upper case and validate `^FS-[0-9A-HJKMNP-TV-Z]{10}$` before querying.

**State transitions**: `Placed` is the only status. Fulfilment, cancellation, and refunds are
outside MVP scope and no UI or action changes order status. A CHECK constraint keeps the
database aligned with the model until a future migration widens it.

### 11. `order_items`

Immutable purchase-time snapshots of each ordered line (FR-048, SC-011). No foreign key to
`products` or `product_variants` ensures later catalogue edits or deletions never alter orders.

| Column             | Type    | Constraints                                                        | Notes                        |
| ------------------ | ------- | ------------------------------------------------------------------ | ---------------------------- |
| `id`               | INTEGER | PK AUTOINCREMENT                                                   |                              |
| `order_id`         | INTEGER | NOT NULL, FK → `orders.id` ON DELETE CASCADE                       |                              |
| `position`         | INTEGER | NOT NULL, default 0                                                | Preserves cart display order |
| `product_name`     | TEXT    | NOT NULL                                                           | Name at purchase time        |
| `size`             | TEXT    | NOT NULL                                                           | Selected size snapshot       |
| `colour`           | TEXT    | NOT NULL                                                           | Selected colour snapshot     |
| `unit_price_minor` | INTEGER | NOT NULL, `CHECK (unit_price_minor >= 0)`                          | Price at purchase time       |
| `quantity`         | INTEGER | NOT NULL, `CHECK (quantity >= 1)`                                  |                              |
| `line_total_minor` | INTEGER | NOT NULL, `CHECK (line_total_minor = unit_price_minor * quantity)` |                              |

**Indexes**: `order_items(order_id, position)`.

**Validation on read**: the sum of `line_total_minor` for an order equals `orders.subtotal_minor`;
tests assert this for every placed order.

### 12. `rate_limit_counters`

Fixed-window counters for checkout abuse protection (R-10). Holds no personal data: IP
addresses are HMAC-SHA-256 hashed with `RATE_LIMIT_SECRET`.

| Column         | Type    | Constraints                    | Notes                                     |
| -------------- | ------- | ------------------------------ | ----------------------------------------- |
| `key`          | TEXT    | PK                             | `checkout:ip:<hmac>` or `checkout:global` |
| `window_start` | INTEGER | NOT NULL                       | Epoch milliseconds of the window start    |
| `count`        | INTEGER | NOT NULL, `CHECK (count >= 0)` | Attempts in the current window            |

**Indexes**: `rate_limit_counters(window_start)` for expired-row cleanup.

**Rule**: `consumeCheckoutAttempt(key, limit=10, windowMs=600_000, now)` runs in a transaction:
if no row or `now - window_start >= windowMs`, upsert `(now, 1)` and allow; otherwise if
`count < limit`, increment and allow; else deny. Both the per-IP key (limit 10) and the global
key (limit 100) must allow. Denied attempts still return a friendly message. Every checkout
attempt counts, regardless of validation outcome. Rows expired for more than one window are
deleted opportunistically.

## Validation Rules

Input is validated with shared Zod 4 schemas on the client for immediate feedback and always again
on the server, which is authoritative.

### Checkout form (FR-042, FR-043, SC-009)

| Field            | Rule                                                                                                                   | Plain-language error                                                                                                                   |
| ---------------- | ---------------------------------------------------------------------------------------------------------------------- | -------------------------------------------------------------------------------------------------------------------------------------- |
| Full name        | Required after trim; 1–100 characters                                                                                  | "Enter your full name." / "Full name must be 100 characters or fewer."                                                                 |
| Email            | Required after trim; valid email shape; ≤ 254 characters                                                               | "Enter your email address." / "Enter a valid email address, like name@example.com." / "Email address must be 254 characters or fewer." |
| Phone            | Required after trim; only digits, spaces, hyphens, parentheses, and one leading `+`; 7–15 digits                       | "Enter your phone number." / "Enter a valid phone number with 7 to 15 digits."                                                         |
| Delivery address | Required after trim; 1–500 characters                                                                                  | "Enter your delivery address." / "Delivery address must be 500 characters or fewer."                                                   |
| `checkoutToken`  | Required UUID matching the cart's current token; else checkout is stale and the shopper is asked to return to the cart | "Your checkout has expired. Return to your cart to try again."                                                                         |

- Whitespace-only values are treated as missing.
- Multiple errors are all returned keyed by field name and displayed inline next to each field
  and in an error summary at the top of the form; the summary links to each field, receives
  focus, and focus then moves to the first invalid field.
- Valid entries remain populated after a failed submission; invalid entries are preserved so the
  shopper can correct them.
- No card, bank, wallet, or other payment fields exist in the schema or form (FR-041).

### Cart mutations

| Action input                       | Rule                                                                                                       |
| ---------------------------------- | ---------------------------------------------------------------------------------------------------------- |
| `addToCart.productSlug`            | Non-empty slug matching an existing product                                                                |
| `addToCart.size`                   | Must match a size offered by the product; for a single-size product the UI submits it automatically        |
| `addToCart.colour`                 | Must match a colour offered by the product; for a single-colour product the UI submits it automatically    |
| Resolved variant                   | Must exist and have `stock > 0`; otherwise the cart is unchanged with a plain-language unavailable message |
| `changeCartLineQuantity.variantId` | Positive integer identifying a line in the caller's cart                                                   |
| `changeCartLineQuantity.delta`     | Exactly `+1` or `-1`                                                                                       |
| `removeCartLine.variantId`         | Positive integer identifying a line in the caller's cart                                                   |

The caller's cart is always taken from the `fs_cart_id` cookie, never from a submitted cart ID;
line actions never read or write another cart's lines.

## Derived Calculations (FR-034, FR-038, SC-004)

All calculations use integer minor units and live in pure functions under
`src/features/pricing` and `src/features/cart`.

- **Line total** = `unit_price_minor × quantity` (current product price).
- **Valid line** = variant and product exist, and `1 <= quantity <= stock`.
- **Subtotal** = sum of line totals for valid lines only. Invalid lines are excluded.
- **Delivery fee** = `store_settings.delivery_fee_minor` when at least one valid line exists and
  the cart is non-empty; otherwise not charged.
- **Total** = `subtotal + delivery fee` for payable lines. When no valid line exists, payable
  subtotal, delivery fee, and total are all `0` in the payable summary and checkout is blocked.
- **Header cart count** = sum of quantities of all lines currently stored in the cart (empty cart
  shows `0`).
- **Order totals** at placement: since all lines must be valid, `subtotal` is the sum of all line
  totals, delivery fee is the store's flat fee, and `total = subtotal + delivery fee`. These
  values are stored on the order with the currency code.
- Formatting: `formatMoney` uses `Intl.NumberFormat(locale, { style: 'currency', currency,
currencyDisplay: 'narrowSymbol', minimumFractionDigits: 2, maximumFractionDigits: 2 })`.
  Price display never shows a fractional minor unit and always shows two decimals (for example
  `£24.00`).

## Cart and Checkout Behaviour Rules

1. **Add to cart**: reject incomplete selection with a message naming what to choose; reject an
   out-of-stock variant without changing the cart; merge into the existing line when the variant
   already exists, capping at stock and returning a stock-limit message when already at stock;
   otherwise insert a line with quantity 1. Return the updated item count and a confirmation
   link to `/cart`.
2. **Change quantity**: `+1` when at stock leaves the quantity unchanged and returns the
   stock-limit message; `-1` at quantity 1 is not offered (the button is disabled) and the server
   rejects the mutation; any change returns updated line, cart totals, and header count.
3. **Remove line**: deletes the line; deleting the last line deletes the cart and clears the
   cookie; the page shows the empty-cart state.
4. **Cart re-check**: every cart read recomputes validity against live catalogue data. A line
   whose variant is missing or has `stock = 0` is flagged "Unavailable"; a line with
   `quantity > stock` is flagged "Only N left". Checkout is disabled while any line is invalid.
5. **Checkout gate** (`/checkout`): if the cart is missing, empty, or contains any invalid line,
   redirect (or render) the shopper to `/cart` with a plain-language explanation and no order
   can be submitted. All lines valid ⇒ render form, order summary, and "Cash on Delivery" as the
   only payment method.
6. **Price changes**: because cart lines do not store prices, updated catalogue prices appear in
   the cart and checkout on next render and are stored on the order at placement.

## Order Placement Transaction (FR-044 to FR-048, SC-005)

`placeOrder` is a Server Action executed on the server with no client-trusted prices, totals, or
status:

1. Parse and validate the form (including `checkoutToken` UUID).
2. **Idempotent replay**: if an order already exists with `checkout_token = token`, redirect to
   its confirmation. This makes repeat clicks, retries, and back-button resubmissions return the
   original order.
3. Apply checkout rate limiting; if denied, return a friendly wait message with the form
   entries preserved and no writes.
4. Begin a `BEGIN IMMEDIATE` SQLite transaction.
5. **Re-check the order, then load the cart**: inside the transaction, re-check `orders` by
   `checkout_token` (covers a concurrent submission that committed first); if found, end the
   transaction and return that order's reference for an idempotent redirect. Otherwise load the
   cart by cookie; require it to exist and `carts.checkout_token = token`. A missing or
   mismatched cart/token returns "Your checkout has expired..." with no order.
6. Load all lines joined to variants and products. Require at least one line and every line
   valid (`quantity <= stock`). If not, roll back, preserve cart and form entries, and return a
   structured failure naming each affected product and whether it is unavailable or has only N
   left.
7. For each line, run the guarded stock update
   `UPDATE product_variants SET stock = stock - ?, updated_at = ? WHERE id = ? AND stock >= ?`.
   If fewer than one row changes, roll back and return the insufficient-stock failure naming the
   item.
8. Insert the `orders` row with the generated reference, customer details, monetary snapshots,
   `payment_method`, `currency_code`, `checkout_token`, `source_cart_id`, and `status = 'Placed'`.
   Then insert one `order_items` row per line in cart order (position starting at 0). Propagate
   the guard through the whole transaction: if the `checkout_token` unique constraint fails, roll
   back and redirect to the existing order.
9. Delete the cart row (cascading to `cart_lines`) and expire the `fs_cart_id` cookie.
10. Commit and redirect (HTTP 303) to `/order-confirmation/[reference]`. If the redirect itself
    is retried, the order already exists and the confirmation page is directly readable by
    reference; no duplicate order can be created.

Any thrown error inside the transaction rolls back every stock and order write: no order, no
partial order, and no stock change. The confirmation page loads the order and items by
reference and renders only stored snapshot values; it never requires the cart cookie.

## State Transitions

| Entity         | From                               | Event                                  | To                         | Side effects                                                                   |
| -------------- | ---------------------------------- | -------------------------------------- | -------------------------- | ------------------------------------------------------------------------------ |
| Product        | Available (some variant stock > 0) | Last variant stock reaches 0 via order | Out of Stock               | Card stays listed with "Out of Stock" label; details page disables Add to Cart |
| Product        | Out of Stock                       | Stock becomes > 0 (seed/admin data)    | Available                  | Normal purchasing resumes                                                      |
| Cart           | None                               | First `addToCart`                      | Active                     | Cart row created, cookie set, line inserted                                    |
| Cart           | Active                             | Last line removed                      | None                       | Cart row deleted, cookie cleared                                               |
| Cart           | Active                             | Successful `placeOrder`                | Placed (cart removed)      | Order + items created, stock decremented, cookie cleared                       |
| Cart           | Active                             | 30 days idle                           | Purged                     | Row and lines deleted opportunistically                                        |
| Order          | —                                  | Successful transaction                 | `Placed`                   | Immutable snapshot; no further transitions in MVP                              |
| Checkout token | Issued with cart                   | Order placed                           | Consumed (stored on order) | Replays resolve to the same order; cart deleted                                |

## Seed Data Requirements (FR-063, SC-011)

`npm run db:seed` (implemented in `src/db/seed.ts` with `tsx`) upserts by stable natural keys so
it can be run repeatedly without creating duplicates or deleting orders. It must create:

- **Store settings**: store name, currency (`GBP`, `en-GB` as the documented sample), flat
  delivery fee (for example `£4.99` → `499`), hero content, short delivery and returns summaries
  (quoting the same fee and payment method), and complete Delivery, Returns, Privacy, and Contact
  text. Delivery text quotes the same fee and "Cash on Delivery".
- **At least 3 active categories** (seed uses 4: Women, Men, Accessories, Footwear), each with a
  unique slug and display order. Every seeded category contains at least one product.
- **At least 2 collections** (seed uses 3) with unique slugs, preview image paths plus alt text,
  distinct `created_at` values so "Latest Collections" ordering is deterministic, and ordered
  membership rows. At least one product belongs to two collections.
- **At least 12 products** (seed uses 16) covering all categories, each with a unique slug, name,
  description, price in minor units, featured flag, display order, one or more images (position 0
  plus at least one product with multiple gallery images), and variants defining at least one size
  and one colour.
- **Edge-case coverage in the seed** (stable fixtures used by quickstart and tests):
  - **Fully out of stock** — slug `heritage-knit-scarf`, category Accessories; every variant
    has `stock = 0` (catalogue "Out of Stock" label; details page disabled Add to Cart).
  - **Single option in both dimensions** — slug `everyday-leather-belt`, category Accessories;
    one size (`One Size`) and one colour (`Black`), both auto-selected.
  - **Partial stock** — slug `tailored-linen-shirt`, category Women; four sizes and two colours
    with at least one in-stock and at least one zero-stock size/colour combination; has multiple
    gallery images and belongs to two collections (`new-season-essentials` and `weekend-edit`).
  - **Equal price** — slugs `classic-crew-tee` ("Classic Crew Tee", Men) and
    `essential-cotton-tee` ("Essential Cotton Tee", Women) share the same `price_minor`
    (for example 1800); price sorts order them A–Z by name.
  - **Long content** — one product with a long name and a long description (for example
    "Relaxed-Fit Organic Cotton Overshirt with Contrast Stitching") for overflow checks.
  - **Featured mix** — at most 8 products with `is_featured = 1`; at least one product without
    the flag so both states exist.
  - **Collections** — three collections with distinct `created_at` days: `timeless-basics`
    (oldest), `weekend-edit`, `new-season-essentials` (newest); the homepage lists the three
    newest first, so they appear as new-season-essentials, weekend-edit, timeless-basics.
- All catalogue image paths resolve to local assets under `public/images/` with recorded width
  and height matching the files, and all `alt_text` values are non-empty and descriptive.

## Data Access and Integrity Notes

- Repositories in `src/db/repositories/` own all queries: `catalogue.ts` (categories, collections,
  products, images, variants), `settings.ts`, `carts.ts`, `orders.ts`, and
  `rateLimit.ts`. Pages and actions call repositories; domain functions remain pure.
- Foreign keys are always enabled. Deleting a category or variant that products/lines depend on
  is restricted; collections cascade membership; carts cascade lines; orders cascade items.
- Order placement is the only writer that changes `product_variants.stock`; it does so only
  through the guarded decrement inside the transaction.
- Catalogue reads for a listing use summary projections (product + category + main image +
  price/availability derived from an aggregate over variants) and load full details only on the
  product page.
- No table stores payment-card data, raw IP addresses, passwords, or account credentials.
- Data retention: orders (with customer name, email, phone, delivery address) are retained for
  order fulfilment and later business records; carts and rate-limit counters are transient and
  purged automatically after 30 days / one window respectively. The Help & Policies Privacy
  section describes this in plain language.
