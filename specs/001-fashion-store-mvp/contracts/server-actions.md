# Server Action Contracts: Fashion Store MVP

**Feature**: [spec.md](../spec.md) | **Plan**: [plan.md](../plan.md) | **Date**: 2026-12-20

All store mutations go through **Next.js Server Actions** implemented under
`src/features/cart/actions.ts` and `src/features/checkout/actions.ts`, with business rules in pure
domain modules and persistence in `src/db/repositories/`. There are no public REST endpoints and no
admin actions in the MVP. Catalogue search/filter/sort is a plain `GET` form, not an action.

## Shared Rules

- **Caller identity**: cart-scoped actions derive the cart from the `fs_cart_id` cookie (see
  [routes.md](./routes.md)). They never accept a cart ID from form data and never touch another
  cart's rows.
- **Server authority**: actions never trust client-supplied prices, totals, delivery fees,
  product availability, stock, order status, payment method, or currency. Those values are
  re-derived from the database inside the action.
- **Validation**: every action parses its input with a Zod 4 schema, shared with client-side
  form feedback where practical. Server validation is authoritative. Unknown fields are stripped.
- **Return values**: plain, JSON-serializable objects. Dates are ISO strings. Result objects are
  returned for all expected outcomes; only a successful `placeOrder` throws Next's
  `redirect()` (HTTP 303). Unexpected exceptions are caught at the action boundary, logged
  without PII, and returned as a generic `unexpected` failure with a plain-language message.
- **Customer-facing text**: `message` and `fieldErrors` contain ready-to-display plain-language
  sentences. `reason` and `fieldErrors` keys are stable internal identifiers for tests and
  logging; codes are never rendered to shoppers.
- **Announcements**: the UI announces `message` through an always-mounted polite live region for
  cart actions and through an alert/live region for errors and checkout outcomes (FR-058).
- **Cookie writes**: a new cart cookie is set only when a valid `addToCart` creates a cart. The
  cookie is cleared when the last line is removed or an order is placed. Invalid requests never
  create a cart or cookie.
- **Revalidation**: successful cart mutations update `last_activity_at`/`updated_at` and call
  `revalidatePath('/', 'layout')` and `revalidatePath('/cart')` so the header count and cart page
  reflect the change. Failed mutations make no cart/line writes.
- **Idempotency and concurrency**: quantity/removal actions are naturally repeatable per click
  and guarded server-side; order placement is explicitly idempotent via `checkoutToken`.

## Common Cart Result Envelope

All three cart actions return `CartActionResult`:

```ts
type CartReason =
  | 'ok'
  | 'added'
  | 'quantity_updated'
  | 'removed'
  | 'missing_selection'
  | 'validation'
  | 'product_not_found'
  | 'variant_unavailable'
  | 'out_of_stock'
  | 'stock_limit'
  | 'cart_empty'
  | 'line_not_found'
  | 'invalid_quantity'
  | 'unexpected';

interface CartTotals {
  itemCount: number; // sum of quantities of all stored lines; 0 for empty cart
  hasInvalidLines: boolean; // any line missing, stock 0, or quantity > stock
  subtotalMinor: number; // payable subtotal: valid lines only
  deliveryFeeMinor: number; // store flat fee when at least one valid line exists, else 0
  totalMinor: number; // subtotalMinor + deliveryFeeMinor
}

interface CartActionResult {
  status: 'success' | 'error';
  reason: CartReason;
  message: string; // plain-language, safe to render and announce
  fieldErrors?: Partial<Record<'productSlug' | 'size' | 'colour' | 'variantId' | 'delta', string>>;
  cart: CartTotals;
  empty?: boolean; // true when the cart no longer exists / has no lines
  line?: {
    variantId: number;
    quantity: number;
    unitPriceMinor: number; // current catalogue price
    lineTotalMinor: number; // unitPriceMinor * quantity
    stock: number; // current variant stock
  };
  limit?: number; // maximum quantity (available stock) for stock_limit errors
}
```

`cart` is always present so the header count and cart totals can be updated even after an error.
When the cart is empty, `itemCount`, `subtotalMinor`, `deliveryFeeMinor`, and `totalMinor` are `0`
and `empty` is `true`.

---

## 1. `addToCart`

**Location**: `src/features/cart/actions.ts` → `addToCart(input)`
**Used by**: product details purchase panel (FR-025 to FR-027, FR-023, FR-024, FR-028).

### Input

```ts
interface AddToCartInput {
  productSlug: string; // required; product to add
  size?: string; // required in practice; omitted/empty when shopper has not chosen
  colour?: string; // required in practice; omitted/empty when shopper has not chosen
}
```

Form fields with the same names are submitted from `/products/[slug]`. Values are trimmed.
`size` and `colour` are optional at the schema level so the action can return a plain-language
"what still needs choosing" message instead of a generic validation failure.

### Behaviour (in order)

1. **Parse input**. Missing/blank `productSlug` → `validation` with field error
   `"This product is no longer available."` No cart is created.
2. **Load product by slug** with images/variants. Missing product →
   `product_not_found`, message `"This product is no longer available."`, field error on
   `productSlug`, current cart returned unchanged (no cart creation).
3. **Check required selections**. Let `sizes` be the distinct sizes across the product's variants
   (including zero-stock variants) and `colours` likewise.
   - Missing/blank `size` and/or `colour`: return `missing_selection` with field errors
     `"Choose a size."` and/or `"Choose a colour."`, message `"Choose a size and colour to add
this item to your cart."` (or the single missing dimension, e.g. `"Choose a size to add
this item to your cart."`). Cart/cookie unchanged.
   - A provided value not among the product's sizes/colours → `variant_unavailable` with field
     error `"Choose an available size."` or `"Choose an available colour."`, message `"That
option isn't available for this product."` Cart unchanged.
4. **Resolve the variant** for `(productSlug, size, colour)`.
   - Variant absent → `variant_unavailable` (same message/field error for the relevant
     dimension).
   - `stock === 0` → `out_of_stock`, message `"That size and colour is out of stock. Choose
another option."`, field errors on `size`/`colour` optional; cart unchanged.
5. **Resolve the cart** from the cookie. If the cookie is missing, malformed, or references a
   missing/purged cart, plan to create a new cart (`id = randomUUID()`,
   `checkoutToken = randomUUID()`) inside the transaction. Do not create it until the write is
   confirmed.
6. **Apply the mutation atomically** (`BEGIN IMMEDIATE`):
   - If a line for this cart and variant exists: if `quantity >= stock`, make no change and
     return `stock_limit` with `limit = stock`, message `"Only {stock} of this item are
available."` (singular grammar handled for `1`), and `line` reflecting the unchanged line.
     Otherwise set `quantity = quantity + 1`, update timestamps.
   - If no line exists: insert a line with `quantity = 1`, update `last_activity_at`/`updated_at`
     on the cart (creating the cart first when needed).
   - Enforce the unique `(cart_id, variant_id)` merge rule.
7. **Set cookie** when a cart was created: `fs_cart_id=<uuid>` with attributes from the route
   contract. Refresh the cookie's `Max-Age` when an existing cart is mutated.
8. **Revalidate** and return `{ status: 'success', reason: 'added', message: 'Added to cart.',
cart, line }`. `line.quantity` is the merged quantity; `line.lineTotalMinor` uses the current
   product price. The product page renders the confirmation message with a link to `/cart` and
   updates the header count from `cart.itemCount` (FR-026).

### Failure guarantee

For every error result, neither cart lines nor stock change, and no cart/cookie is created. The
existing cart (if any) and its count are returned unchanged for display.

### Message reference

| Reason                | `fieldErrors`                                                                  | `message`                                                                                                                                                           |
| --------------------- | ------------------------------------------------------------------------------ | ------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `missing_selection`   | `size: "Choose a size."` and/or `colour: "Choose a colour."`                   | `"Choose a size and colour to add this item to your cart."` / `"Choose a size to add this item to your cart."` / `"Choose a colour to add this item to your cart."` |
| `product_not_found`   | `productSlug: "This product is no longer available."`                          | `"This product is no longer available."`                                                                                                                            |
| `variant_unavailable` | `size: "Choose an available size."` or `colour: "Choose an available colour."` | `"That option isn't available for this product."`                                                                                                                   |
| `out_of_stock`        | —                                                                              | `"That size and colour is out of stock. Choose another option."`                                                                                                    |
| `stock_limit`         | —                                                                              | `"Only {N} of this item are available."` (or `"Only 1 of this item is available."`)                                                                                 |
| `validation`          | relevant field                                                                 | `"Check the product options and try again."`                                                                                                                        |
| `unexpected`          | —                                                                              | `"Something went wrong and the item wasn't added. Please try again."`                                                                                               |

---

## 2. `changeCartLineQuantity`

**Location**: `src/features/cart/actions.ts` → `changeCartLineQuantity(input)`
**Used by**: cart page quantity controls (FR-031, FR-032, FR-034, FR-035, FR-038).

### Input

```ts
interface ChangeCartLineQuantityInput {
  variantId: number; // positive integer; numeric strings are coerced by the schema
  delta: 1 | -1; // +1 or -1; string "1"/"-1" coerced; any other value rejected
}
```

### Behaviour (in order)

1. **Parse input** with Zod coercion. Invalid `variantId` or `delta` → `validation` with the
   relevant field error and message `"That quantity change isn't valid."` Cart unchanged.
2. **Resolve the cart** from the cookie (`fs_cart_id`). Missing/invalid cookie or missing cart →
   `cart_empty`, `empty: true`, message `"Your cart is empty."`, all totals `0`, and clear any
   stale cookie. No line is created.
3. **Inside a transaction** (`BEGIN IMMEDIATE`), load the line by `(cartId, variantId)` joined
   to its variant and product.
   - Line absent → `line_not_found`, message `"That item is no longer in your cart."`, return
     freshly computed current cart totals and `revalidatePath('/cart')`. No changes.
   - `delta === -1`:
     - `quantity <= 1` → `invalid_quantity`, message `"Quantity can't be less than 1. Use Remove
to take this item out of your cart."`, line unchanged. (Normal UI disables the button at
       1; the server enforces it.)
     - Otherwise set `quantity = quantity - 1`, update `updated_at` and cart
       `last_activity_at`/`updated_at`.
   - `delta === 1`:
     - If `stock === 0` → `out_of_stock` (or `stock_limit` with `limit = 0`), message `"This item
is no longer available. Remove it from your cart to continue."`, no change.
     - If `quantity >= stock` → `stock_limit`, `limit = stock`, message `"Only {stock} of this
item are available."` (or singular), quantity stays at `stock`, no change. The UI
       announces this message (FR-032).
     - Otherwise set `quantity = quantity + 1`, update timestamps.
   - The new quantity never exceeds `stock` and never drops below `1`.
4. **Commit** and compute totals from live catalogue data (valid lines only; invalid lines
   excluded). Return `status: 'success'`, `reason: 'quantity_updated'`, message `"Quantity
updated."`, `cart`, and the updated `line` (current `unitPriceMinor`, `lineTotalMinor`,
   `stock`, `quantity`). Revalidate the layout and `/cart`.

### Notes

- Adding the same product with a different size or colour is a different `variantId` and is
  never merged.
- Price is always the product's current price; nothing about price is accepted from the client.
- If a line is already invalid because stock fell below quantity, `-1` remains available down to
  1; `+1` returns `stock_limit` and changes nothing. A shopper makes the line valid by reducing
  to `stock` or removing it.

---

## 3. `removeCartLine`

**Location**: `src/features/cart/actions.ts` → `removeCartLine(input)`
**Used by**: cart page "Remove" button (FR-030, FR-039, FR-035).

### Input

```ts
interface RemoveCartLineInput {
  variantId: number; // positive integer; numeric strings coerced
}
```

### Behaviour

1. **Parse input**. Invalid `variantId` → `validation` with message `"That item couldn't be
removed. Please try again."` and field error on `variantId`.
2. **Resolve cart** from cookie. Missing cart → return success-like no-op:
   `status: 'success'`, `reason: 'removed'`, `empty: true`, message `"Your cart is empty."`,
   `cart` zeros, and clear any stale cookie. Double-submits are harmless.
3. **Inside a transaction** (`BEGIN IMMEDIATE`):
   - Delete the row matching `(cartId, variantId)`. If no row existed, treat as an idempotent
     success and recompute current totals.
   - If the cart now has no lines, delete the cart row (cascading lines) and clear the
     `fs_cart_id` cookie. Otherwise update `last_activity_at`/`updated_at`.
4. **Recompute** totals from current catalogue data for remaining lines. Return `status:
'success'`, `reason: 'removed'`, message `"Item removed from your cart."` (or `"Your cart is
empty."` when no lines remain), `cart` (`itemCount: 0` etc.), and `empty: true` when
   applicable. Revalidate the layout and `/cart`.

The cart page uses the returned state to update totals and header count and announces the
message. When `empty` is true it renders the empty-cart state with "Browse Products"
(FR-037, FR-039).

The cart page uses the returned state to update totals and header count and announces the
message. When `empty` is true it renders the empty-cart state with "Browse Products"
(FR-037, FR-039).

---

## 4. `placeOrder`

**Location**: `src/features/checkout/actions.ts` → `placeOrder(input)`; transactional core in
`src/features/checkout/place-order.ts`
**Used by**: checkout form (FR-040 to FR-049).

### Input

```ts
interface PlaceOrderInput {
  fullName: string;
  email: string;
  phone: string;
  deliveryAddress: string;
  checkoutToken: string; // hidden field rendered from the cart's current token
}
```

Only these five fields are read from the submitted form. Any price, total, delivery fee,
payment-method, status, or currency field is ignored.

### Result

```ts
type CheckoutField = 'fullName' | 'email' | 'phone' | 'deliveryAddress' | 'checkoutToken';
type PlaceOrderReason =
  | 'ok'
  | 'validation'
  | 'rate_limited'
  | 'cart_empty'
  | 'checkout_expired'
  | 'items_unavailable'
  | 'unexpected';

interface AffectedItem {
  productName: string;
  size: string;
  colour: string;
  reason: 'unavailable' | 'insufficient_stock';
  availableQuantity: number; // 0 for unavailable
}

interface PlaceOrderResult {
  status: 'success' | 'error';
  reason: PlaceOrderReason;
  message: string; // plain language, safe to display/announce
  values: {
    // echoed raw entries for form preservation
    fullName: string;
    email: string;
    phone: string;
    deliveryAddress: string;
  };
  fieldErrors?: Partial<Record<CheckoutField, string>>;
  affectedItems?: AffectedItem[];
  reference?: string; // present on success/replay
}
```

On success (or idempotent replay) the exported Server Action does not return a value to the
browser: it clears the cart cookie, revalidates the root layout, and calls
`redirect(`/order-confirmation/${reference}`)` (HTTP 303). The core function returns the success
result above so integration tests can assert it directly. The `redirect()` exception MUST NOT be
caught by the action's generic error handler.

### Behaviour (in order)

1. **Extract and normalize** raw strings from the form (`''` for absent fields). Echo them back
   in `values` on every error so the shopper's entries are preserved. Never echo
   `checkoutToken` in `values`.
2. **Token shape check**: `checkoutToken` must be a valid UUID. If not, return `validation` with
   `fieldErrors.checkoutToken = "Your checkout has expired. Return to your cart to try again."`
   and message the same. No rate-limit consumption and no order/cart write. (The UI shows a link
   to `/cart`.)
3. **Idempotent replay check**: look up `orders` by `checkout_token`. If an order exists, return
   success with its `reference` (message `"Your order has already been placed."`); the action
   redirects to the existing confirmation. Replays do not consume rate-limit attempts and never
   create another order (FR-045, SC-005).
4. **Rate limit** (Constitution V, R-10): compute `ipKey = HMAC-SHA-256(RATE_LIMIT_SECRET,
clientIp)` and consume one attempt in a short transaction, incrementing both the per-IP
   fixed window (limit 10 per 10 minutes) and the global fixed window (limit 100 per 10 minutes).
   Allow only when both resulting counts are within their limits. If denied, return
   `rate_limited`, message `"Please wait a few minutes before trying again."`, values preserved,
   no cart/stock/order change. Every non-replay submission reaching this step counts, including
   ones that later fail field validation.
   - Client IP derivation: first address in `x-forwarded-for` when present, otherwise
     `x-real-ip`, otherwise the literal `"unknown"` (the deployment must set a trusted proxy
     header). Raw IPs are never stored or logged; only the HMAC hex digest is stored as
     `checkout:ip:<digest>`.
5. **Field validation** with the checkout Zod schema on trimmed values:
   - `fullName`: required after trim; at most 100 characters.
   - `email`: required after trim; valid email; at most 254 characters.
   - `phone`: required after trim; optional single leading `+`; only digits, spaces, hyphens, `(`,
     `)` and `.` thereafter; between 7 and 15 digits inclusive.
   - `deliveryAddress`: required after trim; at most 500 characters.
     If any field is invalid, return `validation` with every invalid field's message in
     `fieldErrors`, message `"Check your details and try again."`, and `values` preserved. No
     transaction, order, stock, or cart change occurs (FR-043, SC-009).
6. **Begin order transaction** (`BEGIN IMMEDIATE`):
   1. Re-check `orders.checkout_token` inside the transaction. If an order now exists (a
      concurrent submission committed first), end the transaction and return the idempotent
      success for that reference (FR-045).
   2. Load the cart from the `fs_cart_id` cookie. Missing cart or zero lines →
      `cart_empty`, message `"Your cart is empty. Add a product before checking out."`, values
      preserved, no order. Missing/invalid cookie is handled the same way.
   3. Verify `cart.checkout_token === checkoutToken`. Mismatch → `checkout_expired`, message
      `"Your checkout has expired. Return to your cart to try again."`, values preserved, no
      order.
   4. Load every line joined to its variant and product (line order preserved by insertion or
      `created_at`/`rowid`). If there are no lines → `cart_empty`.
   5. Validate every line: variant and product must exist with `stock > 0` and
      `quantity <= stock`. Collect **all** invalid lines into `affectedItems` with
      `availableQuantity` = current stock (`0` for missing/unavailable). If any exist, roll back
      and return `items_unavailable` with values preserved, message naming the affected items,
      and the cart unchanged (FR-047, SC-010).
   6. For each valid line in order, run the guarded decrement:
      `UPDATE product_variants SET stock = stock - :quantity, updated_at = :now WHERE id =
:variantId AND stock >= :quantity`. If `changes !== 1`, throw an internal
      `StockConflictError` naming that line to roll back the entire transaction; after rollback,
      re-read current stock and return `items_unavailable` for that item. No partial stock change
      can survive.
   7. Compute totals in integer minor units from the loaded current prices and the store's flat
      delivery fee: `lineTotal = unitPriceMinor * quantity`; `subtotal = Σ lineTotals`;
      `deliveryFee = store_settings.delivery_fee_minor`; `total = subtotal + deliveryFee`.
   8. Generate the unique order reference (`FS-` + 10 Crockford Base32 chars from 8 random
      bytes, retrying up to 5 times on a `reference` collision).
   9. Insert the `orders` row with `reference`, `checkout_token`, `source_cart_id`, `status =
'Placed'`, trimmed customer fields, `subtotal_minor`, `delivery_fee_minor`, `total_minor`,
      `payment_method = 'Cash on Delivery'` (fixed server-side), `currency_code` from store
      settings, and `created_at = now`. Insert one `order_items` row per cart line with
      `position` starting at 0 and snapshot fields `product_name`, `size`, `colour`,
      `unit_price_minor`, `quantity`, `line_total_minor` (FR-048).
   10. Delete the cart row (cascading `cart_lines`). Commit. If a unique-constraint failure on
       `orders.checkout_token` occurs despite the re-check, roll back, look up that token's
       existing order, and return idempotent success; no second order or stock change persists.
7. **Post-commit**: clear the `fs_cart_id` cookie (`Max-Age=0`), revalidate the root layout so
   the header count is zero, and redirect to `/order-confirmation/<reference>`.

### Order-level message reference

| Reason              | `message`                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                | Extra data                                   |
| ------------------- | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | -------------------------------------------- |
| `ok` (new order)    | `"Order placed."` (browser is redirected immediately)                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                    | `reference`                                  |
| `ok` (replay)       | `"Your order has already been placed."` (browser is redirected)                                                                                                                                                                                                                                                                                                                                                                                                                                                                                          | `reference`                                  |
| `validation`        | `"Check your details and try again."`                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                    | `fieldErrors` (all invalid fields), `values` |
| `rate_limited`      | `"Please wait a few minutes before trying again."`                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                       | `values`                                     |
| `cart_empty`        | `"Your cart is empty. Add a product before checking out."`                                                                                                                                                                                                                                                                                                                                                                                                                                                                                               | `values`                                     |
| `checkout_expired`  | `"Your checkout has expired. Return to your cart to try again."`                                                                                                                                                                                                                                                                                                                                                                                                                                                                                         | `values`                                     |
| `items_unavailable` | Single item: `"We couldn't place your order because {Product} ({Colour}, {Size}) is no longer available. Your cart and details are still here. Please review your cart."` or `"We couldn't place your order because only {N} of {Product} ({Colour}, {Size}) are available. Your cart and details are still here. Please review your cart."` Multiple items: `"We couldn't place your order because some items are no longer available or have limited stock: {Product 1}, {Product 2}. Your cart and details are still here. Please review your cart."` | `affectedItems` list                         |
| `unexpected`        | `"Something went wrong and your order wasn't placed. Your cart and details are still here. Please try again."`                                                                                                                                                                                                                                                                                                                                                                                                                                           | `values`                                     |

Pluralisation in item messages uses `1` → "Only 1 of ... is available" variant when needed.

### Field error reference (`fieldErrors`)

| Field             | Condition                      | Message                                                          |
| ----------------- | ------------------------------ | ---------------------------------------------------------------- |
| `fullName`        | blank                          | `"Enter your full name."`                                        |
| `fullName`        | longer than 100 characters     | `"Full name must be 100 characters or fewer."`                   |
| `email`           | blank                          | `"Enter your email address."`                                    |
| `email`           | malformed                      | `"Enter a valid email address, like name@example.com."`          |
| `email`           | longer than 254 characters     | `"Email address must be 254 characters or fewer."`               |
| `phone`           | blank                          | `"Enter your phone number."`                                     |
| `phone`           | malformed or wrong digit count | `"Enter a valid phone number with 7 to 15 digits."`              |
| `deliveryAddress` | blank                          | `"Enter your delivery address."`                                 |
| `deliveryAddress` | longer than 500 characters     | `"Delivery address must be 500 characters or fewer."`            |
| `checkoutToken`   | missing/not a UUID             | `"Your checkout has expired. Return to your cart to try again."` |

Whitespace-only values are treated as blank. Server errors are collected for every invalid field
in one pass, in the field order above.

### Guarantees

- **Exactly-once**: for a given `checkout_token`, at most one `orders` row exists (database
  unique constraint) and exactly one set of stock decrements commits. Replays redirect to the same
  confirmation page and never consume stock or rate-limit attempts.
- **All-or-nothing**: any validation, expiry, stock conflict, insert failure, or unexpected error
  rolls back the transaction, leaving all variant stock, the cart, and existing orders untouched.
  No partial order can be created.
- **No client trust**: totals, delivery fee, prices, currency, payment method, and status are
  computed/stored on the server. Customer input is used only for the five form fields, and only
  after validation and trimming.
- **Privacy**: logs contain at most a correlation ID and failure category; no names, emails,
  phone numbers, addresses, raw IPs, or tokens are logged. No card/bank/wallet data is collected.

## Security and Abuse-Check Notes for Actions

- All queries use Drizzle's parameter binding; no string-concatenated SQL.
- `fs_cart_id` and `checkoutToken` are validated as UUIDs before use; references are validated
  against their fixed pattern before lookup.
- Cart and order reads always filter by the caller's cookie/unique key. Actions never return
  another cart's or another order's data.
- Responses contain only the structured fields documented above; internal error messages and
  stack traces never cross the action boundary.
- `RATE_LIMIT_SECRET` (32+ random bytes) is required in production and read only on the server
  (never `NEXT_PUBLIC_`); `.env.example` documents a placeholder. The rate limiter fails closed to
  a friendly `unexpected`/`rate_limited` response rather than allowing unlimited attempts if the
  secret is missing in production.
- Server Action tests must cover: every validation branch, expired/mismatched token, empty cart,
  each affected-item case, rollback leaving stock/cart unchanged, double submission/replay,
  concurrent submissions with the same token, rate-limit boundary (10th allowed, 11th denied),
  cookie clearing on success, and plain-language messages containing no codes.

## Action Traceability

| Action                          | Requirements                           | Success criteria               | Acceptance scenarios     |
| ------------------------------- | -------------------------------------- | ------------------------------ | ------------------------ |
| `addToCart`                     | FR-023 to FR-028, FR-033, FR-035       | SC-004, SC-010                 | US3 scenarios 2–6        |
| `changeCartLineQuantity`        | FR-031, FR-032, FR-034, FR-035, FR-038 | SC-004, SC-010                 | US4 scenarios 2, 3, 5, 9 |
| `removeCartLine`                | FR-030, FR-034, FR-035, FR-037, FR-039 | SC-004, SC-010                 | US4 scenarios 1, 6, 8    |
| `placeOrder` (incl. rate limit) | FR-040 to FR-049; Constitution V       | SC-004, SC-005, SC-009, SC-010 | US5 scenarios 1–7        |
