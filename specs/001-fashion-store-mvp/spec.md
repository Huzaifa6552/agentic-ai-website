# Feature Specification: Fashion Store MVP

**Feature Branch**: `001-fashion-store-mvp`

**Created**: 2026-12-20

**Status**: Draft

**Input**: User description: "Build a modern, beginner-friendly fashion e-commerce website where customers can browse clothing products, view product details, add items to a shopping cart, and place orders. The MVP includes a homepage, a product catalogue with category filter, name search and price sorting, product details with sizes and colours, a shopping cart, Cash on Delivery checkout with order confirmation, a consistent responsive and accessible interface, and structured product data ready for future administration."

## User Scenarios & Testing _(mandatory)_

### User Story 1 - Browse and find products in the catalogue (Priority: P1)

A shopper opens the product catalogue and sees fashion products in a responsive grid. They narrow
the list to a category, search by product name, and sort by price to find something they want to
buy.

**Why this priority**: Finding products is the foundation of the store; no other shopping activity
is possible without a browsable, searchable catalogue.

**Independent Test**: Open the catalogue with the sample products, apply a category filter, a name
search, and both price sorts, and confirm the displayed products, result count, and ordering match
the chosen criteria.

**Acceptance Scenarios**:

1. **Given** the catalogue contains products in several categories, **When** the shopper opens the
   catalogue, **Then** every product is shown as a card with its image, name, price, and category,
   and the total result count is displayed.
2. **Given** the shopper selects a category filter, **When** the list updates, **Then** only
   products in that category are shown, the active filter is visible, and the result count
   reflects the filtered list.
3. **Given** the shopper enters part of a product name in any letter case, **When** the search is
   applied, **Then** only products whose names contain that text are shown.
4. **Given** products with different prices are displayed, **When** the shopper sorts by price low
   to high or high to low, **Then** products are ordered accordingly, with equal prices ordered by
   name A–Z.
5. **Given** a category filter, a search term, and a price sort are active, **When** the shopper
   combines them, **Then** all three apply together and the result count reflects the combined
   result.
6. **Given** no product matches the active filter and search, **When** the list updates, **Then** a
   plain-language "no products found" message is shown with an action that clears the filter and
   search.
7. **Given** a product is out of stock in every variant, **When** it appears in the catalogue,
   **Then** its card is clearly marked "Out of Stock" while remaining viewable.
8. **Given** a mobile viewport of 320 px wide, **When** the catalogue is displayed, **Then** cards,
   filters, search, and sort remain usable with no horizontal page scrolling.

---

### User Story 2 - Discover promotions and collections on the homepage (Priority: P2)

A shopper lands on the homepage and sees a promotional hero, featured products, the latest
collections, and category links. They follow a call to action, category link, or collection link
to reach the products they are interested in.

**Why this priority**: The homepage is the store's front door and drives discovery, but it depends
on product, category, and collection data and leads into the catalogue.

**Independent Test**: Open the homepage with sample data and confirm the hero, featured products,
latest collections, and category navigation render; follow each call to action and confirm it
opens the expected catalogue view or product page.

**Acceptance Scenarios**:

1. **Given** the store has promotional content, **When** the shopper opens the homepage, **Then** a
   hero section displays the promotional headline, supporting text, image, and at least one
   call-to-action button that navigates to the catalogue.
2. **Given** products are marked as featured, **When** the homepage loads, **Then** a "Featured
   Products" section shows up to eight featured product cards (image, name, price, category), each
   linking to its product details page.
3. **Given** collections exist, **When** the homepage loads, **Then** a "Latest Collections"
   section shows up to three most recently created collections, each with its name, preview image,
   and a link to the catalogue filtered to that collection.
4. **Given** the store has active categories, **When** the shopper uses the homepage category
   navigation, **Then** the catalogue opens pre-filtered to the selected category.
5. **Given** no products are marked as featured or no collections exist, **When** the homepage
   loads, **Then** the corresponding section is hidden and the remaining sections display without
   errors.
6. **Given** the homepage is viewed on a small mobile screen, **When** the shopper opens the
   category navigation, **Then** it expands and collapses using keyboard and touch, and the hero
   and product cards remain readable without horizontal scrolling.

---

### User Story 3 - View product details and choose a size and colour (Priority: P3)

A shopper opens a product to inspect its images, description, and price, chooses an available size
and colour, and adds the item to the cart.

**Why this priority**: Shoppers need complete product information and variant choice before
buying; this unlocks the cart and checkout flows.

**Independent Test**: Open a product from the catalogue, verify its details and image gallery,
select an available size and colour, add it to the cart, and confirm the header cart count
increases.

**Acceptance Scenarios**:

1. **Given** a product with multiple images, **When** the shopper opens its details page, **Then**
   the page shows a main image, a way to view the additional images, the product name,
   description, price, category, and available sizes and colours.
2. **Given** a product has one available size or colour, **When** the page loads, **Then** that
   option is selected automatically; when a dimension has several options, **Then** the shopper
   must choose one before adding to cart.
3. **Given** a size and colour combination is out of stock, **When** the shopper considers that
   combination, **Then** it is clearly marked unavailable and cannot be added to the cart.
4. **Given** the shopper has selected an in-stock size and colour, **When** they activate "Add to
   Cart", **Then** one unit is added, the header cart count increases, and a confirmation message
   appears with a link to the cart.
5. **Given** the shopper activates "Add to Cart" without completing the required selections,
   **When** the action is attempted, **Then** the cart is unchanged and a plain-language message
   tells the shopper what still needs to be selected.
6. **Given** a product is out of stock in every variant, **When** its details page is opened,
   **Then** the page shows an "Out of Stock" status and the "Add to Cart" action is disabled.
7. **Given** a link points to a product that does not exist, **When** the page is opened, **Then**
   a plain-language "product not found" message and a link back to the catalogue are shown.

---

### User Story 4 - Manage the shopping cart (Priority: P4)

A shopper reviews the items in the cart, changes quantities, removes items, and sees the subtotal,
delivery fee, and total update automatically.

**Why this priority**: The cart lets shoppers adjust their order before paying; it depends on
products being viewable and addable.

**Independent Test**: Add several variants, open the cart, increase and decrease quantities,
remove an item, refresh the browser, and verify line items, totals, and the header count remain
correct.

**Acceptance Scenarios**:

1. **Given** items are in the cart, **When** the shopper opens the cart, **Then** each line shows
   the product image, name, size, colour, unit price, quantity, and line total.
2. **Given** two lines in the cart, **When** the shopper changes a quantity, **Then** that line
   total, the subtotal, and the total update automatically, the flat delivery fee remains shown
   in the summary, and the header item count updates.
3. **Given** a cart line has quantity 1, **When** the shopper views its quantity controls,
   **Then** decreasing below 1 is not possible and removing the line requires the separate
   "Remove" action.
4. **Given** the shopper adds the same product with the same size and colour again, **When** the
   cart is viewed, **Then** the existing line quantity increases by one; a different size or
   colour appears as a separate line.
5. **Given** a line quantity equals the available stock, **When** the shopper attempts to increase
   it further, **Then** the quantity stays at the maximum and a plain-language stock-limit message
   is shown.
6. **Given** items are in the cart, **When** the shopper removes a line, **Then** the line
   disappears and the subtotal and total recalculate automatically.
7. **Given** items are in the cart, **When** the shopper navigates to other pages and refreshes
   the browser, **Then** the cart contents and header count are preserved.
8. **Given** the cart is empty, **When** the shopper opens it, **Then** a friendly empty-cart
   message and a "Browse Products" action are shown, and checkout is unavailable.
9. **Given** a cart line's variant has become unavailable or its quantity exceeds current stock,
   **When** the cart or checkout is opened, **Then** the line is clearly flagged, excluded from
   the payable total, and checkout remains blocked until the shopper removes or adjusts it.

---

### User Story 5 - Place an order with Cash on Delivery (Priority: P5)

A shopper enters their contact and delivery details, reviews the order summary, places the order
with Cash on Delivery, and receives an on-screen order confirmation.

**Why this priority**: This completes the purchase and delivers the business value of the store;
it depends on the cart and catalogue flows.

**Independent Test**: With valid items in the cart, submit the checkout form, confirm the order
confirmation details, and verify exactly one order record is created and the cart is emptied.

**Acceptance Scenarios**:

1. **Given** a non-empty, valid cart, **When** the shopper proceeds to checkout, **Then** the page
   shows the checkout form, an itemized order summary with subtotal, delivery fee, and total, and
   "Cash on Delivery" as the only payment method, with no card or bank detail fields.
2. **Given** the shopper submits the form with missing or invalid name, email, phone, or delivery
   address, **When** validation runs, **Then** no order is created, each invalid field shows a
   plain-language error, the shopper's valid entries are kept, and focus moves to the first
   invalid field.
3. **Given** all required fields are valid and every cart line is available, **When** the shopper
   places the order, **Then** exactly one order is created, stock is reduced, the cart is emptied,
   and an order confirmation is displayed.
4. **Given** the order confirmation is displayed, **When** the shopper reviews it, **Then** it
   shows the order reference, customer name and contact details, delivery address, each item with
   size, colour, quantity, unit price and line total, subtotal, delivery fee, total, and a clear
   statement that payment is made in cash on delivery.
5. **Given** the shopper clicks "Place Order" repeatedly or refreshes the confirmation page,
   **When** the system processes this, **Then** only one order exists for that checkout and the
   same confirmation remains available.
6. **Given** an item becomes unavailable or stock is insufficient at the moment the order is
   placed, **When** the shopper submits, **Then** no order or partial order is created, the cart
   and entered details are preserved, and a plain-language message identifies the item and the
   next step.
7. **Given** a saved order is reviewed later, **When** it is retrieved for fulfilment, **Then** it
   contains the order reference, items, quantities, prices and totals captured at purchase time,
   customer contact, delivery address, "Cash on Delivery" payment method, initial status, and
   creation timestamp.

---

### User Story 6 - Understand delivery, returns, privacy, and contact information (Priority: P6)

A shopper wants to know how delivery, returns, privacy, and contact work and opens the Help &
Policies page from any page in the store.

**Why this priority**: Trust information supports purchase decisions and meets the project
constitution's requirement for global help and policy links; the core shopping journeys work
without it, so it has the lowest priority.

**Independent Test**: From any storefront page, follow the footer link to Help & Policies and
confirm the delivery, returns, privacy, and contact sections display.

**Acceptance Scenarios**:

1. **Given** the shopper is on any customer-facing page, **When** they view the footer, **Then** a
   link to "Help & Policies" is available.
2. **Given** the shopper opens Help & Policies, **When** the page loads, **Then** clearly titled
   sections for Delivery, Returns, Privacy, and Contact are shown with plain-language content.
3. **Given** the shopper wants to return to shopping, **When** they use the global navigation or a
   link on the Help & Policies page, **Then** they can return to the homepage or catalogue.

---

### Edge Cases

- **Unknown product link**: requesting a product that does not exist shows a "product not found"
  state with a link back to the catalogue.
- **Single-option size or colour**: the only option is selected automatically; no selection
  prompt is shown for that dimension.
- **Every variant out of stock**: the product stays visible in the catalogue and details page with
  an "Out of Stock" label, and adding to cart is impossible.
- **Partial stock**: only size-and-colour combinations with stock are selectable; unavailable
  combinations are clearly marked and cannot be added.
- **Cart quantity limits**: quantity cannot drop below 1 through the quantity control; quantity
  cannot exceed current stock; the stock-limit message explains the maximum.
- **Same variant added twice**: the existing cart line quantity increases instead of creating a
  duplicate line; different variants of the same product stay on separate lines.
- **Stock or availability changes while in the cart**: affected lines are flagged, excluded from
  the payable total, and must be removed or reduced before checkout.
- **Price changes while in the cart or checkout**: the cart and checkout show current catalogue
  prices, and the order records the prices applied at the time the order is placed.
- **Product or category catalogue is empty**: catalogue shows a friendly empty state; homepage
  sections that depend on products or collections are hidden while the hero stays usable.
- **Search edge cases**: leading or trailing spaces are ignored, letter case is ignored, special
  characters are treated as literal text without causing errors, and a search with no matches
  shows the no-results state.
- **Combined criteria**: category filter, collection view, search, and price sort can be active
  together; clearing them restores the full catalogue.
- **Equal prices**: price-sorted results list equal-priced products in name order A–Z.
- **Empty or invalid cart entry to checkout**: a direct request for checkout with an empty or
  invalid cart shows a plain-language message and returns the shopper to the cart; no order can
  be submitted.
- **Invalid checkout input**: missing values, whitespace-only values, malformed email, phone
  numbers outside 7–15 digits, and over-length entries are rejected with field-level messages, and
  all valid entries are preserved.
- **Duplicate order attempts**: rapid repeated clicks on "Place Order", browser back, or a refresh
  of the confirmation page never create a second order.
- **Failure at order placement**: if an item becomes unavailable or stock is insufficient when the
  order is submitted, no order or partial order is created, the cart and form entries are kept,
  and the message names the affected item.
- **Return visit to the confirmation page**: refreshing the confirmation shows the same order
  details; opening the confirmation without a placed order shows a plain-language message with a
  link to the catalogue.
- **Long content**: long product names, descriptions, and category names wrap without clipping,
  overlapping, or causing horizontal scrolling at any supported viewport.
- **Image fails to load**: the layout remains stable and the image's alternative text or a neutral
  placeholder is shown.
- **Direct access to Help & Policies**: the page is reachable from the footer on every page and
  can be left through global navigation.

## Requirements _(mandatory)_

### Functional Requirements

#### Storefront Shell & Navigation

- **FR-001**: Every customer-facing page MUST display the same global header containing the store
  name or logo linking to the homepage, category navigation, a search entry point, and a cart
  link showing the current total item count.
- **FR-002**: Every customer-facing page MUST display the same global footer with links to the
  Help & Policies page, the homepage, and the catalogue.
- **FR-003**: Category navigation MUST list every active category (a category containing at least
  one product); selecting a category MUST open the catalogue pre-filtered to that category.
- **FR-004**: On mobile and tablet viewports, category navigation MUST collapse into a menu that
  opens and closes using keyboard and touch while the search entry point and cart link remain
  reachable.
- **FR-005**: From the homepage, each primary journey — browse the catalogue, search or filter
  products, view product details, view the cart, and reach checkout — MUST be reachable in no
  more than three interactions.
- **FR-006**: Error, empty, and not-found states MUST explain in plain language what happened and
  offer the next available action; customer-facing messages MUST NOT contain error codes or
  technical jargon.

#### Homepage

- **FR-007**: The homepage hero MUST show a promotional headline, supporting text, a promotional
  image, and at least one call-to-action that opens the catalogue.
- **FR-008**: The homepage MUST show a "Featured Products" section with up to eight products
  marked as featured, each displayed as a card with image, name, formatted price, and category
  and linking to its product details page; the section MUST be hidden when no products are
  featured.
- **FR-009**: The homepage MUST show a "Latest Collections" section with up to three collections
  ordered newest first by creation date, each showing the collection name, preview image, and a
  link to the catalogue filtered to that collection; the section MUST be hidden when no
  collections exist.
- **FR-010**: The homepage MUST include a category navigation section listing every active
  category, each linking to the catalogue pre-filtered to that category.
- **FR-011**: When the catalogue contains no products, the homepage MUST hide product-dependent
  sections and keep the hero and global navigation usable.

#### Product Catalogue

- **FR-012**: The catalogue MUST display products in a responsive grid; each product card MUST
  show the product image, name, price in the store currency, and category, and MUST link to that
  product's details page.
- **FR-013**: The product grid MUST show at least 1 card per row below 480 px, at least 2 cards
  per row from 480 px, at least 3 from 768 px, and at least 4 from 1024 px, without horizontal
  page scrolling.
- **FR-014**: The catalogue MUST support filtering by one category at a time with an "All"
  option; the active category MUST be visibly identified and MUST be clearable.
- **FR-015**: The catalogue MUST support search by product name using case-insensitive partial
  matching on trimmed text; special characters MUST be treated as literal text, and an empty
  search MUST return all products in scope.
- **FR-016**: The catalogue MUST support a store-defined default order plus price sorting in both
  directions ("Price: Low to High" and "Price: High to Low"); products with equal prices MUST be
  ordered by name A–Z.
- **FR-017**: Category filter, collection view, search, and price sort MUST combine so that
  displayed products satisfy all active criteria at once.
- **FR-018**: The catalogue MUST display the number of products in the current result set and
  identify the active search, category, or collection criteria; a visible action MUST clear them
  and restore the full catalogue.
- **FR-019**: A collection view opened from a collection link MUST show only that collection's
  products, display the collection name, and allow returning to the full catalogue.
- **FR-020**: When no products match the active criteria, the catalogue MUST show a plain-language
  no-results message with an action that clears the search and filters.
- **FR-021**: Products that are out of stock in every variant MUST remain visible in the catalogue
  and be clearly labelled "Out of Stock".

#### Product Details

- **FR-022**: The product details page MUST show the product name, description, price in the
  store currency, category, one or more images (a main image with access to any additional
  images), and the available sizes and colours.
- **FR-023**: Every product MUST define at least one size and at least one colour; when a
  dimension has only one option, it MUST be selected automatically, and otherwise the shopper
  MUST choose one option in each dimension before adding to cart.
- **FR-024**: Unavailable size-and-colour combinations MUST be clearly marked as unavailable and
  MUST NOT be selectable or addable to the cart.
- **FR-025**: "Add to Cart" MUST add an item only when a complete, in-stock variant is selected;
  activating it without a valid selection MUST leave the cart unchanged and show a plain-language
  message describing what still needs to be selected.
- **FR-026**: A successful add-to-cart MUST add one unit of the selected variant, update the
  header cart count immediately, and show a visible confirmation with a link to the cart.
- **FR-027**: Adding the same product with the same size and colour again MUST increase the
  existing cart line quantity by one up to the available stock; reaching the limit MUST show a
  plain-language stock-limit message.
- **FR-028**: When a product is out of stock in every variant, its details page MUST show an "Out
  of Stock" status and disable "Add to Cart".
- **FR-029**: Requesting the details page of a product that does not exist MUST show a
  plain-language "product not found" state with a link back to the catalogue.

#### Shopping Cart

- **FR-030**: The cart MUST list each line with the product image, name, selected size, selected
  colour, unit price, quantity, and line total, and MUST provide a quantity control and a separate
  "Remove" action for each line.
- **FR-031**: The quantity control MUST increase and decrease a line quantity by one; quantity
  MUST remain at least 1 (decrease MUST be disabled at 1) and MUST NOT exceed the variant's
  available stock.
- **FR-032**: Attempting to raise a quantity above available stock MUST keep the quantity at the
  maximum and show a plain-language stock-limit message.
- **FR-033**: Adding the same product with the same size and colour MUST merge into one cart
  line; a different size or colour of the same product MUST create a separate line.
- **FR-034**: The cart MUST automatically calculate each line total (unit price × quantity), the
  subtotal (sum of line totals), the store's flat delivery fee, and the total (subtotal + delivery
  fee); all monetary amounts MUST use the store currency with two decimals and MUST update
  whenever items or quantities change.
- **FR-035**: The header cart item count MUST equal the total number of units in the cart and
  MUST update whenever items are added, removed, or changed.
- **FR-036**: Cart contents MUST persist across page navigation and browser refresh on the same
  device.
- **FR-037**: An empty cart MUST show a friendly message and a "Browse Products" action, and MUST
  NOT allow the shopper to proceed to checkout.
- **FR-038**: The cart and checkout MUST re-check every line against current catalogue data for
  availability and current price; a line whose product or variant is unavailable, or whose
  quantity exceeds current stock, MUST be flagged, excluded from the payable total, and MUST block
  checkout until it is removed or reduced to an available quantity.
- **FR-039**: Removing a line MUST remove it immediately and recalculate subtotal, delivery fee,
  total, and header item count; removing the last line MUST show the empty-cart state.

#### Checkout & Orders

- **FR-040**: Checkout MUST be available only from a non-empty cart in which every line is valid;
  a direct request for checkout with an empty or invalid cart MUST return the shopper to the cart
  with a plain-language explanation and MUST NOT allow an order to be placed.
- **FR-041**: The checkout page MUST show the checkout form, an itemized order summary (each item
  with size, colour, quantity, unit price, and line total; subtotal; flat delivery fee; total),
  and "Cash on Delivery" as the only payment method; no card, bank, or wallet fields may be shown
  or requested.
- **FR-042**: The checkout form MUST collect Full Name (required, maximum 100 characters), Email
  (required, valid email format, maximum 254 characters), Phone (required, 7 to 15 digits,
  allowing spaces, hyphens, parentheses, and a leading plus sign), and Delivery Address (required
  free text, maximum 500 characters).
- **FR-043**: Form validation MUST run on submission, treat whitespace-only values as missing,
  and, when any field is invalid, create no order, show a plain-language error for each invalid
  field linked to that field, preserve all valid entries, announce an error summary, and move
  focus to the first invalid field.
- **FR-044**: Placing a valid order MUST create exactly one order, reduce the stock of each
  ordered variant by the ordered quantity without stock becoming negative, empty the cart, and
  display the order confirmation.
- **FR-045**: While an order submission is in progress, the "Place Order" action MUST be disabled
  with a visible progress indication; repeated activations and page refreshes MUST NOT create a
  duplicate order, and refreshing the confirmation MUST continue to show the same order.
- **FR-046**: The order confirmation MUST show the unique order reference, customer name, email,
  phone, delivery address, each item with name, size, colour, quantity, unit price and line total,
  subtotal, delivery fee, total, the payment method "Cash on Delivery", and a clear statement that
  payment is due in cash when the order is delivered.
- **FR-047**: If an order cannot be placed — for example, a variant became unavailable or stock is
  insufficient at submission — no order or partial order may be created, the cart and entered
  customer details MUST be preserved, and a plain-language message MUST identify the affected item
  and the next step.
- **FR-048**: Each order MUST record a unique order reference, creation timestamp, status
  (initially "Placed"), customer name, email, phone, delivery address, item snapshots (product
  name, size, colour, unit price, quantity, line total), subtotal, delivery fee, total, and
  payment method ("Cash on Delivery"); order records MUST NOT change when catalogue details or
  prices change later.
- **FR-049**: Checkout MUST NOT require account creation or sign-in.

#### Help & Policies

- **FR-050**: A Help & Policies page MUST exist with clearly titled sections for Delivery,
  Returns, Privacy, and Contact, written in plain language.
- **FR-051**: The Delivery section MUST state the flat delivery fee and the "Cash on Delivery"
  payment method applied at checkout, and the Privacy section MUST describe the customer data
  collected at checkout (name, email, phone, delivery address) and why it is collected.

#### Responsive, Accessible & Consistent Interface

- **FR-052**: Every customer-facing page MUST work on mobile (320–767 px), tablet (768–1023 px),
  and desktop (1024 px and wider) with no horizontal page scrolling, overlapping, or clipped
  content at 320, 375, 768, 1024, and 1440 px widths.
- **FR-053**: Every interactive control MUST have a touch target of at least 44 × 44 CSS pixels
  with adequate spacing on touch viewports.
- **FR-054**: Every interactive element MUST be operable by keyboard alone in a logical order,
  with a visible focus indicator that is never removed without an equivalent replacement.
- **FR-055**: Pages MUST use semantic landmark regions (header, navigation, main content,
  footer), one logical heading hierarchy, a descriptive page title, and form controls with
  programmatically associated visible labels.
- **FR-056**: Informative images MUST have meaningful alternative text; decorative images MUST be
  hidden from assistive technology.
- **FR-057**: Text and interface components MUST meet WCAG 2.2 AA contrast (at least 4.5:1 for
  normal text and 3:1 for large text and meaningful non-text elements), and colour MUST NOT be the
  only means of conveying meaning such as stock status, availability, or errors.
- **FR-058**: State changes MUST be announced to assistive technology, including cart count
  changes, add-to-cart confirmations, quantity updates, validation errors, and order submission
  outcomes.
- **FR-059**: Motion MUST respect the reduce-motion preference, and no essential content or action
  may depend on animation or auto-playing media.
- **FR-060**: Operations that take longer than 100 ms MUST show visible progress feedback.
- **FR-061**: All customer-facing pages MUST share one consistent visual system — header, footer,
  navigation, typography, colour roles, spacing, buttons, form fields, and product cards — with
  consistent terminology (for example, "cart" everywhere) and one price format.
- **FR-062**: Customer-facing pages MUST meet the performance budgets and "good" Core Web Vitals
  thresholds defined in the project constitution, including for the homepage, catalogue, and
  product details pages on mobile.

#### Data Structure & Administration Readiness

- **FR-063**: Product, category, collection, variant, store-settings, and order data MUST be held
  as structured records with the fields and relationships defined in Key Entities, separate from
  page layouts, so that product management can be added later without restructuring existing data.
- **FR-064**: Store-wide settings and content — store name, currency display, flat delivery fee,
  homepage hero promotion, and Help & Policies content — MUST be defined as structured, editable
  content that can be updated without changing page layouts.
- **FR-065**: Each product MUST have a single shared record used by the homepage, catalogue,
  product details, cart, and new orders, so updates to its name, description, price, images, or
  availability appear consistently wherever it is shown; placed orders MUST keep the
  purchase-time snapshot described in FR-048.

### Key Entities

- **Product**: A fashion item available in the store. Attributes: name, description, price in the
  store currency, exactly one category, one or more images (each with alternative text), a
  featured flag, a display order, a creation date, zero or more collections it belongs to, and
  one or more variants. A product is available only when at least one variant has stock.
- **Category**: A browsing group such as Women, Men, or Accessories. Attributes: name,
  description, display order, and the products assigned to it. A category is active when it
  contains at least one product.
- **Collection**: A curated, named grouping of products (for example, a seasonal edit).
  Attributes: name, description, preview image, creation date, and an ordered list of one or more
  products; a product may belong to several collections.
- **Product Variant**: A specific purchasable combination of one size and one colour for a
  product. Attributes: size, colour, and whole-unit stock quantity (zero or greater). Size and
  colour are unique together within a product; a variant is in stock when its stock quantity is
  greater than zero.
- **Shopping Cart**: A guest shopper's temporary selection of variants and quantities on one
  device. Each line holds one variant and a quantity from 1 to that variant's available stock;
  line totals, subtotal, flat delivery fee, and total are derived from the store's prices and
  settings. A cart is not an order.
- **Order**: A confirmed request to purchase placed through checkout. Attributes: unique order
  reference, creation timestamp, status (initially "Placed"), customer name, email, phone,
  delivery address, item snapshots (product name, size, colour, unit price, quantity, line total),
  subtotal, flat delivery fee, total, and payment method ("Cash on Delivery"). Orders are
  immutable with respect to later catalogue changes.
- **Store Settings**: Single store-wide configuration and content: store name and logo, currency
  and its display format, flat delivery fee, homepage hero promotional content, and the Help &
  Policies content (delivery, returns, privacy, contact).

### Out of Scope (MVP)

- Online payments of any kind (cards, bank transfer, digital wallets) and payment-provider
  integrations; Cash on Delivery is the only payment method.
- Customer accounts, sign-in, saved addresses, order history, wish lists, and favourites.
- Product reviews, ratings, recommendations, and personalised content.
- Discount codes, coupons, promotional pricing rules, tax calculation, multi-currency, and
  multi-language support.
- Product-management screens, order-management screens, image uploads, and bulk data imports;
  the MVP only keeps the data structured for these to be added later.
- Automated email or SMS order notifications and marketing messages.
- Live shipment tracking, returns workflows, multiple delivery methods or shipping tiers, and
  free-delivery thresholds.
- Advanced search (fuzzy matching, synonyms, descriptions) and filtering by price, size, or
  colour.
- Editorial blog content, user-generated content, and third-party analytics or marketing tools.
- Administration of promotional banners beyond one active homepage hero promotion.

## Success Criteria _(mandatory)_

### Measurable Outcomes

- **SC-001**: At least 90% of first-time test shoppers complete a purchase from the homepage to
  the order confirmation without assistance in under 4 minutes.
- **SC-002**: Every primary journey — browsing the catalogue, searching or filtering products,
  viewing product details, reviewing the cart, and reaching checkout — is reachable from the
  homepage in no more than three interactions.
- **SC-003**: With up to 200 products in the catalogue, each search, category filter, collection
  view, and price sort action updates the displayed products, result count, and ordering within
  1 second, and 100% of displayed products match the active criteria.
- **SC-004**: Displayed line totals, subtotal, delivery fee, and order total are accurate for 100%
  of tested combinations of products, prices, quantities, and delivery fee, including repeated
  quantity changes and removals.
- **SC-005**: 100% of successful checkouts create exactly one order with accurate item, contact,
  address, total, and payment-method data; repeated submissions and page refreshes never create
  duplicate orders.
- **SC-006**: Homepage, catalogue, product details, cart, checkout, confirmation, and Help &
  Policies pages show no horizontal page scrolling, overlapping, or clipped content at 320, 375,
  768, 1024, and 1440 px widths.
- **SC-007**: Every core shopping journey can be completed using only a keyboard, and core pages
  pass automated WCAG 2.2 AA checks with zero critical or serious violations, confirmed by manual
  checks of focus visibility and contrast.
- **SC-008**: Homepage, catalogue, and product details pages meet the "good" Core Web Vitals
  thresholds on mobile: Largest Contentful Paint ≤ 2.5 s, Interaction to Next Paint ≤ 200 ms, and
  Cumulative Layout Shift ≤ 0.1.
- **SC-009**: Every invalid checkout submission is rejected with 100% of invalid fields
  identified in plain language, valid entries preserved, and the order placeable on the next
  corrected attempt.
- **SC-010**: 100% of empty, no-result, unavailable-item, and order-failure cases show a
  plain-language message naming the next action; no customer-facing message exposes technical
  details.
- **SC-011**: All sample catalogue records and placed orders contain the fields defined in Key
  Entities and maintain valid relationships, confirming the data is complete and ready for a
  future management interface without restructuring.
- **SC-012**: In usability testing with at least five first-time shoppers, at least 90% find a
  named product within 30 seconds using search or category navigation.

## Assumptions

- The store sells men's and women's fashion in one market and one language (English) for the MVP;
  multi-language and multi-currency support are out of scope.
- Shoppers check out as guests; no account creation or sign-in is required or offered. They use
  current evergreen browsers on mobile, tablet, or desktop with browser storage enabled.
- A single store-wide currency applies. All prices are tax-inclusive and displayed with two
  decimals and the store's currency symbol; tax is not calculated separately.
- A single flat delivery fee, set in store settings, applies to every order and is shown
  separately in the cart, checkout, order summary, and confirmation. Free-delivery thresholds,
  shipping tiers, and carrier selection are out of scope.
- Cash on Delivery is the only payment method. The storefront never collects or stores card,
  bank, or wallet details and does not depend on any payment provider.
- Order confirmation is displayed on screen immediately after placement and stays available after
  a refresh. The shopper's email and phone are collected for order contact and fulfilment only;
  automated email or SMS notifications are out of scope.
- Inventory is tracked as a whole-unit stock quantity per size-and-colour variant. A variant is
  purchasable only when its stock is greater than zero. Stock is reduced when an order is placed;
  stock is not reserved while items sit in a cart.
- Each product belongs to exactly one category and may belong to zero or more curated
  collections. "Latest Collections" are the three most recently created collections; each
  collection supplies its own preview image.
- "Featured Products" are products flagged as featured in catalogue data; up to eight are shown
  on the homepage. The homepage hero presents one active promotion at a time.
- The MVP launches with a pre-populated sample catalogue of at least 12 fashion products across at
  least three categories and at least two collections, covering men's and women's items, each with
  images, descriptions, prices, sizes, colours, and stock. Store staff update structured content
  directly; no administration interface is included.
- The catalogue is expected to hold up to 200 products for MVP performance and usability
  validation.
- Policies (delivery, returns, privacy, contact) are maintained as plain-language store content on
  the single Help & Policies page; the store owner supplies the specific policy wording, and it
  stays consistent with the store settings used at checkout.
- Cart contents belong to one browser and device: they survive navigation and refresh on that
  device but are not shared across devices and are lost if browser data is cleared.
- Images and typefaces are local or free to use; no paid external services or APIs are assumed,
  in line with the project constraint.
- Everything listed under Out of Scope (MVP) is deferred and MUST NOT be built as part of this
  MVP.
