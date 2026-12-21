# UI Contracts: Fashion Store MVP

**Feature**: [spec.md](../spec.md) | **Plan**: [plan.md](../plan.md) | **Date**: 2026-12-20

This contract defines the shared visual system, component inventory, interaction states, and
accessibility rules for every customer-facing page. It is the reference for implementation and
for component/end-to-end tests.

## Visual Direction

A calm, editorial fashion-store look: warm ivory canvas, white content surfaces, charcoal-brown
ink, a deep burgundy brand colour, generous whitespace, a serif display face for headings and
product names, and a clean sans-serif for body and interface text. Promotional emphasis comes
from typography and imagery rather than decoration, overlays, or dense badges. No pop-ups,
promotional overlays, carousels, or auto-playing media.

## Design Tokens (single source of truth)

Tokens are declared once in `src/app/globals.css` using Tailwind CSS 4's `@theme` block (CSS
custom properties). Components and pages consume token utilities/classes only; raw hex colours,
pixel font sizes, and arbitrary spacing values are prohibited in component/page class names
(Constitution III, VI).

### Colour tokens

| Token                   | Value                    | Role and contrast                                               |
| ----------------------- | ------------------------ | --------------------------------------------------------------- |
| `--color-canvas`        | `#FAF7F2`                | Page background (warm ivory)                                    |
| `--color-surface`       | `#FFFFFF`                | Cards, header, sheets, form controls                            |
| `--color-surface-muted` | `#F1ECE4`                | Hover surfaces, summary panels, image placeholders              |
| `--color-ink`           | `#1E1B18`                | Primary text on canvas/surface/muted (≥ 14:1)                   |
| `--color-ink-muted`     | `#5A534B`                | Secondary text/meta on light surfaces (≥ 6:1)                   |
| `--color-border`        | `#D9D1C7`                | Decorative dividers/card edges only (not sole control boundary) |
| `--color-border-strong` | `#837A6E`                | Control borders (≥ 3:1 on surface/canvas)                       |
| `--color-brand`         | `#7B2D2D`                | Primary buttons/links on light surfaces (white on brand ≥ 8:1)  |
| `--color-brand-strong`  | `#5C1F1F`                | Brand hover/active                                              |
| `--color-on-brand`      | `#FFFFFF`                | Text/icons on brand fills                                       |
| `--color-focus`         | `#0B4F9C`                | Focus outline (≥ 3:1 against canvas/surface)                    |
| `--color-danger`        | `#A3221C`                | Error text/border on light (≥ 6:1)                              |
| `--color-danger-soft`   | `#FDEDEB`                | Error notice background (ink text on it)                        |
| `--color-success`       | `#1E6B43`                | Success text/icons on light (≥ 5:1)                             |
| `--color-success-soft`  | `#EAF5EE`                | Success notice background                                       |
| `--color-warning`       | `#6B4A00`                | Low-stock/notice text on light (≥ 7:1)                          |
| `--color-warning-soft`  | `#FFF4D6`                | Low-stock/notice background                                     |
| `--color-overlay`       | `rgba(30, 27, 24, 0.45)` | Optional backdrop for image lightbox if ever added              |

Rules:

- Body text uses `ink` or `ink-muted` on `canvas`/`surface`/`surface-muted`. Brand colour is used
  for links and primary fills with `on-brand` text. Status meaning always includes text and an
  icon, not colour alone.
- Disabled controls use `surface-muted` fill, `ink-muted` text, and keep a visible label; they
  are exempt from contrast minimums but must remain legible and be clearly marked `disabled`.
- Contrast is verified in implementation with an automated check and manual review for every
  foreground/background pairing actually used.

### Typography tokens

| Token            | Value                                                       | Usage                                                                                |
| ---------------- | ----------------------------------------------------------- | ------------------------------------------------------------------------------------ |
| `--font-display` | `"DM Serif Display", Georgia, serif`                        | Hero headline, section headings, product detail title, order-confirmation title      |
| `--font-sans`    | `"Inter", system-ui, -apple-system, "Segoe UI", sans-serif` | Body, UI controls, product card names, prices, forms                                 |
| `--text-xs`      | `0.75rem` / `1rem`                                          | Image credits, legal meta (never body copy below 0.875rem except non-essential meta) |
| `--text-sm`      | `0.875rem` / `1.375rem`                                     | Meta, helper text, table labels                                                      |
| `--text-base`    | `1rem` / `1.6`                                              | Body, inputs (16 px minimum prevents mobile zoom)                                    |
| `--text-lg`      | `1.125rem` / `1.7`                                          | Lead paragraphs, product card names                                                  |
| `--text-xl`      | `1.25rem` / `1.5`                                           | Summary headings, subheadings                                                        |
| `--text-2xl`     | `1.5rem` / `1.25`                                           | Section headings on mobile                                                           |
| `--text-3xl`     | `clamp(1.75rem, 1.45rem + 1.5vw, 2.5rem)` / `1.15`          | Page titles                                                                          |
| `--text-4xl`     | `clamp(2.25rem, 1.75rem + 2.2vw, 3.75rem)` / `1.05`         | Hero headline, confirmation title                                                    |

Fonts are self-hosted with `next/font/local` from `src/fonts`: DM Serif Display Regular (400),
Inter Regular (400) and Inter SemiBold (600) as WOFF2 files with their licence files and
`font-display: swap`. Only these three files are preloaded as needed; no other weights are used.
`font-synthesis: none` prevents fake bold/italic. Headings use `text-wrap: balance`; long product
names may break with `overflow-wrap: anywhere` when needed.

### Spacing, layout, shape, and motion tokens

| Category     | Tokens                                                                                                                                                                                                                |
| ------------ | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Spacing      | `--spacing-2xs: 0.25rem`, `--spacing-xs: 0.5rem`, `--spacing-sm: 0.75rem`, `--spacing-md: 1rem`, `--spacing-lg: 1.5rem`, `--spacing-xl: 2rem`, `--spacing-2xl: 3rem`, `--spacing-3xl: 4rem`, `--spacing-4xl: 6rem`    |
| Breakpoints  | `--breakpoint-xs: 30rem` (480 px), `--breakpoint-md: 48rem` (768 px), `--breakpoint-lg: 64rem` (1024 px), `--breakpoint-xl: 80rem` (1280 px); `sm` is removed from the theme to avoid an unplanned 640 px grid change |
| Containers   | Page max width `80rem`; horizontal page gutter `--spacing-md` below `md`, `--spacing-lg` from `md`, `--spacing-xl` from `lg`; prose max width `65ch`                                                                  |
| Touch target | `--size-touch: 2.75rem` (44 px); every interactive element has at least this effective width and height                                                                                                               |
| Radii        | `--radius-sm: 0.25rem` (badges/inputs), `--radius-md: 0.5rem` (buttons/cards), `--radius-lg: 0.75rem` (feature panels), `--radius-pill: 9999px`                                                                       |
| Shadows      | `--shadow-sm` subtle card lift, `--shadow-md` focused/sticky header only; flat design preferred                                                                                                                       |
| Motion       | Durations 150 ms (micro) / 200 ms (entrances); ease-out; only opacity/colour/transform; wrapped in `motion-safe:` and disabled under `prefers-reduced-motion: reduce`                                                 |
| Layers       | `--z-header: 30`, `--z-overlay: 40`, `--z-skip-link: 50`                                                                                                                                                              |
| Grid         | Catalogue/products: 1 column base, 2 columns at `xs`, 3 at `md`, 4 at `lg`; gap `--spacing-md` mobile, `--spacing-lg` from `md`                                                                                       |

### Responsive Bands

- **Mobile**: 320–767 px — single-column layouts, collapsed disclosure navigation, full-width
  primary actions in forms, summary panels stacked after content or before the submit button,
  grid 1 column below 480 px and 2 columns from 480 px.
- **Tablet**: 768–1023 px — grid 3 columns, two-column forms/summary may begin at `md` only when
  each column remains at least 280 px; collapsed navigation remains until `lg`.
- **Desktop**: 1024 px and wider — grid 4 columns, full horizontal category navigation, product
  details and cart/checkout use two columns (content + sticky summary where useful but never
  overlapping content or covering footer links).
- **Test widths**: 320, 375, 390, 768, 1024, 1440 px. No horizontal page scrolling, clipping, or
  overlap at any width; wide content wraps within the viewport. Motion and zoom are checked at
  200% text zoom without loss of content.

## Shared Component Inventory (`src/components`)

Every repeated pattern lives here; route folders in `src/app` compose these components and keep
only route-specific layout.

### Primitives

| Component                         | Contract                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                             |
| --------------------------------- | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `SkipLink`                        | First focusable element; visually hidden until focused; links to `#main`. Uses `z-skip-link`, high-contrast surface + focus ring.                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                    |
| `Button`                          | Native `<button>` with required `type` defaulting to `"button"`. Props: `variant: 'primary' \| 'secondary' \| 'ghost' \| 'danger'`, `size: 'md' \| 'lg' \| 'icon'`, optional `isLoading` (or `pending`), `disabled`. Minimum target 44 × 44 px; `lg` 52 px for hero/checkout primary actions. Primary = brand fill/on-brand text; Secondary = surface fill + `border-strong` + ink text; Ghost = transparent + ink text, hover `surface-muted`; Danger = transparent/soft with `danger` text/icon for Remove. All variants define hover, active, focus-visible (3 px `focus` outline, 2 px offset), disabled, and loading (inline spinner + text, `aria-busy="true"`, disabled, spinner `aria-hidden`, motion-safe). |
| `ButtonLink`                      | Next.js `<Link>` styled by the same `buttonStyles(variant, size)` helper as `Button`. Same target sizes/focus/hover/disabled appearance. Never used for a disabled action; render a disabled `<Button>` instead.                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                     |
| `Icon`                            | Small inline SVG set (bag/cart, search, menu, close/chevron, check, alert triangle, info, minus, plus, spinner) with `aria-hidden="true"` and `focusable="false"` by default; icons alone are never the only label.                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                  |
| `Price`                           | Receives integer `amountMinor` and optional `size` (`sm`/`base`/`lg`); calls the single `formatMoney` helper so every price, line total, fee, and total displays the same currency format with two decimals. Renders `<span class="tabular-nums">`.                                                                                                                                                                                                                                                                                                                                                                                                                                                                  |
| `StatusBadge`                     | Non-interactive inline badge with icon + text. Tones: `neutral`, `danger` ("Out of Stock", "No longer available"), `warning` ("Only N left in stock"), `success`. Uses soft backgrounds with dark text; never colour alone.                                                                                                                                                                                                                                                                                                                                                                                                                                                                                          |
| `Alert` (Notice)                  | Inline message block with icon, title/body text, optional action link. `tone: 'error' \| 'success' \| 'info' \| 'warning'`; `role="alert"` for errors, `role="status"` for polite non-error notices (or the global live region is used). Not a floating toast.                                                                                                                                                                                                                                                                                                                                                                                                                                                       |
| `FormField`                       | Wraps one control: visible `<label>` (or fieldset legend for radio groups), optional hint placed before the control, child control render, and inline error paragraph with icon. Generates stable IDs and passes `aria-describedby` (hint + error IDs) and `aria-invalid` to the control. Error text uses `danger` text plus icon; spacing tokens only. Required fields are not marked only by colour; the form states which fields are required and marks them with text "(required)" or equivalent in the label.                                                                                                                                                                                                   |
| `TextInput`, `Textarea`, `Select` | Native controls styled with tokens: `surface` background, `border-strong` 1 px border, `radius-sm`, min-height 44 px, base text, visible focus ring, disabled muted style. `Select` has a custom chevron with `appearance-none` and adequate right padding. Textarea min-height 96 px, vertical resizing allowed.                                                                                                                                                                                                                                                                                                                                                                                                    |
| `Announcer` / `useAnnouncer`      | Client provider mounted once in the root layout wrapping `{children}`. Renders an always-present visually hidden `<div aria-live="polite" aria-atomic="true" role="status">` whose text is updated via `announce(message)`. Used for add-to-cart confirmations, quantity changes/stock limits, removals, and header count changes. Messages are cleared/replaced reliably so repeated identical messages are announced.                                                                                                                                                                                                                                                                                              |
| `PageContainer`                   | Applies max width, gutters, and vertical section rhythm from tokens; no raw widths.                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                  |
| `Breadcrumbs`                     | `<nav aria-label="Breadcrumb">` with ordered list; last item is plain text (`aria-current="page"`); links are 44 px min-height.                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                      |

### Layout Components

| Component                 | Contract                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                             |
| ------------------------- | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `SiteHeader`              | Server component rendering the sticky/normal header: skip link outside/before header; brand link to `/`; desktop category navigation; search `<form role="search" method="get" action="/catalogue">`; cart link with count; `MobileNav` disclosure below `lg`. Header surface with bottom border. Sticky only if it never obscures focused content; default is static to avoid covering content/anchors.                                                                                                                                                             |
| `MobileNav`               | Client or native-disclosure component using a `<button aria-expanded aria-controls="mobile-nav">` labelled "Menu" (with menu icon) or a styled `<details>/<summary>`; opens a vertical list of active category links plus "All Products". Keyboard: Enter/Space toggles; Tab moves through links in DOM order; Escape closes and returns focus to the toggle when the button pattern is used. Touch: toggle and links are 44 × 44 px. No focus trap; content is not duplicated for assistive tech when closed (hidden attribute/`hidden` class with `display:none`). |
| `SearchForm`              | Used in header and catalogue. Visually labels the input (hidden text on small screens still read by screen readers); placeholder is an example, not the label. Submit button has accessible name "Search"; input `type="search"`, `name="q"`, `enterKeyHint="search"`. On the catalogue page, preserved parameters are carried as hidden inputs.                                                                                                                                                                                                                     |
| `CartLink`                | Link to `/cart` containing cart icon, visible "Cart" text (or icon + count on narrow screens with visually hidden full label), and count. Accessible name always includes the unit count: `"Cart, 0 items"`, `"Cart, 1 item"`, `"Cart, 3 items"`. Emphasised count pill uses ink on brand or brand on soft background with ≥ 3:1 non-text contrast. Count live-updates after actions via announcement; server-rendered count is authoritative.                                                                                                                       |
| `SiteFooter`              | Footer landmark with store name/tagline, links to Help & Policies (`/help`), Home (`/`), and Catalogue (`/catalogue`), and a short "Cash on Delivery" note. Link targets ≥ 44 px tall on touch; stacks vertically on mobile.                                                                                                                                                                                                                                                                                                                                         |
| `SiteShell` / root layout | Composes SkipLink, Announcer provider, SiteHeader, `<main id="main" tabIndex={-1}>`, SiteFooter, and the always-mounted live region. Loads fonts via `next/font/local` and sets metadata template.                                                                                                                                                                                                                                                                                                                                                                   |
| `EmptyState`              | Shared empty-state panel: optional decorative illustration/icon (`aria-hidden`), `<h2>` (or configurable heading level) title, body text, and primary/secondary action slot. Used on empty cart, no catalogue results, empty catalogue, and not-found pages.                                                                                                                                                                                                                                                                                                         |

## Page-Level Shared Components

| Component                           | Contract                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                     |
| ----------------------------------- | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `ProductCard`                       | Displays one product summary: 4:5 fixed-aspect image (`next/image`, `sizes` matching grid, informative alt from `product_images.alt_text`, fallback `surface-muted` + alt text if image fails), product name (configurable heading level: `h3` on homepage under section `h2`, `h2` in catalogue under page `h1`), formatted price, category label, and `StatusBadge` "Out of Stock" when no variant has stock. The whole card is one link to `/products/<slug>` (no nested interactive controls) with a visible hover/focus state (`focus-visible` ring around the card link, not clipped by overflow hidden on ancestors). Long names wrap without clipping.                                                                                                                                                                                                                                                               |
| `ProductGrid`                       | Responsive `<ul>`/list of `ProductCard`s using the grid tokens (1/2/3/4 columns at base/`xs`/`md`/`lg`). Server component.                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                   |
| `ProductGallery`                    | Client component for product details. Props: images ordered with main first. Renders a 4:5 main image container (`priority` for the first image on the product page to protect LCP; `sizes` for detail column), and when there is more than one image a list of thumbnail `<button type="button">` controls (44 × 44 px minimum, `aria-pressed` or `aria-current="true"` on the selected one, accessible name `"Show image {n} of {total}: {alt}"`, thumbnail images with empty alt since the button label carries it). Activating a thumbnail changes the main image (src/alt) without navigation; state is announced politely ("Showing image 2 of 4"). No carousel autoplay, drag-only interaction, or lightbox in the MVP. If an image fails, its reserved 4:5 box remains with neutral background and alt text displayed.                                                                                               |
| `VariantSelector`                   | Client component inside `ProductPurchasePanel`. Two fieldsets with legends "Size" and "Colour"; native radio inputs visually presented as 44 px-minimum pill/box labels with the option text. Single-option dimension is preselected; multi-option dimensions start unselected unless a valid selection exists. Unavailable combinations (size+colour stock 0 or absent) are marked with text and `aria-disabled`/disabled radio; when a partial selection makes an opposite option unavailable for every match, that option renders disabled with a visible "(Out of stock)" suffix (not colour-only). Status text below the fieldsets states "Select a size", "Select a colour", "In stock", "Only N left", or "Out of Stock".                                                                                                                                                                                             |
| `ProductPurchasePanel`              | Client form-bound component wrapping `VariantSelector`, quantity hidden fixed at 1, and the Add to Cart `Button`. Handles missing-selection client validation mirroring the server (message listing what to choose, moves focus to the missing fieldset, announces politely) and still submits to `addToCart` so server validation is authoritative. While pending: button shows "Adding…" with spinner and is disabled; the form is `aria-busy`. On success: `Alert tone="success"` "Added to cart." with a `ButtonLink` "View Cart" (`/cart`), announce message, update header count (via revalidation/action state), keep selections. On error: `Alert tone="error"` with the action's plain-language message, announce it; if stock limit, show "Only N of this item are available." When every variant is out of stock: visible "Out of Stock" status and disabled Add to Cart button; no submission is possible.       |
| `CatalogueControls`                 | Client-enhanced GET filter/sort form; fields and labels are server-rendered as described in routes. Selecting a `Select` or changing search (after a short debounce, ≥ 350 ms) auto-submits when JavaScript is enabled, showing a visible "Updating products…" pending status (`aria-live="polite"`) while navigation is in flight; the "Apply" submit button remains for no-JS and explicit submission. Search input is labelled "Search products by name"; category labelled "Category"; sort labelled "Sort by"; collection labelled "Collection" when shown. Hidden inputs preserve other active criteria.                                                                                                                                                                                                                                                                                                               |
| `ActiveFilterChips`                 | Server-rendered list of chips for search, category, collection, each a link removing that one criterion while preserving the others (sort is preserved for individual removals), with accessible name `"Remove {label} filter: {value}"`. "Clear all" link resets to `/catalogue`; shown when any of search/category/collection is active.                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                   |
| `QuantityControl`                   | Client form controls for a cart line. Props: variantId, product name, size, colour, quantity, stock, disabled flags, pending. Renders Decrease button (`aria-label="Decrease quantity for {name}, {colour}, {size}"`), visible quantity text with visually hidden context, Increase button (`aria-label="Increase quantity for {name}, {colour}, {size}"`). Both buttons 44 × 44 px, disabled during pending; Decrease disabled at quantity 1 and on lines with `stock = 0`. Increase stays enabled at the stock cap so its activation returns the stock-limit message. Pending state uses spinner + `aria-busy` on the control group.                                                                                                                                                                                                                                                                                       |
| `CartLineItem`                      | Server-rendered row with image/name link, labelled "Size"/"Colour" values, unit price, line total, `QuantityControl`, separate Remove `Button` (danger variant; accessible name includes product, colour, size), and `StatusBadge` for invalid lines. On mobile the row stacks image+details above quantity/remove controls; from `md` it uses a compact grid. Mutations announce results and update totals/header count.                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                    |
| `CartSummary`                       | Summary panel with `<h2>` "Order Summary" (via `id` referenced by `aria-labelledby`), definition list rows Subtotal, Delivery, Total (tabular numerals), a Cash on Delivery note, and the checkout control. When checkout is blocked it shows the plain-language explanation linked from a disabled "Proceed to Checkout" `Button` via `aria-describedby`; otherwise a primary `ButtonLink` to `/checkout`.                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                  |
| `ErrorSummary`                      | Used by checkout: focusable (`tabIndex={-1}`) container with `role="alert"`, heading "There is a problem with your details", and an unordered list of anchor links (`href="#fieldId"`) using each field's exact message, plus an "Order could not be placed" variant for order-level failures with a link to `/cart`. Styled with danger border/soft background and icon. Focus management is handled by `CheckoutForm`.                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                     |
| `CheckoutForm`                      | Client component encapsulating the checkout fields, inline validation messages, `ErrorSummary`, payment section, and submit button. Uses `useActionState`/`useFormStatus` (or equivalent) with the `placeOrder` Server Action. On returned field errors: preserve all entered values, render inline errors with `aria-describedby`/`aria-invalid`, render/focus the error summary and announce it, then move focus to the first invalid field in DOM order. On order-level failure: render an alert with action message and `affectedItems` list, preserve values, announce it. While pending: submit disabled with "Placing order…" spinner, form `aria-busy`, pointer double-submits ignored. On success the action redirects; the client does not clear the form before the redirect. Client-side validation mirrors the shared Zod schema on blur/submit for immediate messages but never prevents a final server check. |
| `OrderSummary`                      | Server-rendered checkout summary showing each line (name, size, colour, quantity, unit price, line total), then Subtotal, Delivery, Total, and "Payment method: Cash on Delivery". On mobile it appears after the form fields and before the submit button when feasible without duplicate DOM; on desktop it is a sticky-free sidebar (no overlap with footer).                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                             |
| `OrderConfirmation`                 | Server-rendered composition for the confirmation page: heading, prominent reference, COD statement panel, placed summary, item list, totals list, customer/delivery details, and links. No interactive state beyond links.                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                   |
| `Hero`                              | Homepage promotional section: optional eyebrow, `<h1>` headline, body paragraph, primary `ButtonLink` plus secondary link, and responsive image (`priority`, fixed aspect ratio, informative alt, mobile-first layout stacked text above image or image above text; on desktop two columns).                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                 |
| `CategoryNavList` / `CategoryCards` | Reusable list of active categories linking to `/catalogue?category=<slug>`; used in header/menu, homepage category section, and catalogue filters (as `<option>`s).                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                          |

### Interaction State Matrix

Every interactive component implements the relevant states below; tests cover at least the
states marked with a check.

| Component                           | Default  | Hover / Active | Focus-visible       | Disabled                       | Loading / Pending                  | Error                        | Success / Empty                      |
| ----------------------------------- | -------- | -------------- | ------------------- | ------------------------------ | ---------------------------------- | ---------------------------- | ------------------------------------ |
| `Button` / `ButtonLink`             | ✓        | ✓              | ✓                   | ✓                              | ✓                                  | —                            | —                                    |
| `TextInput` / `Textarea` / `Select` | ✓        | ✓              | ✓                   | ✓                              | —                                  | ✓ (`aria-invalid` + message) | —                                    |
| `MobileNav`                         | ✓ closed | ✓              | ✓                   | —                              | —                                  | —                            | ✓ open                               |
| `SearchForm`                        | ✓        | ✓              | ✓                   | —                              | — (catalogue shows pending status) | —                            | —                                    |
| `ProductCard`                       | ✓        | ✓              | ✓                   | —                              | —                                  | —                            | ✓ out-of-stock badge; image fallback |
| `ProductGallery`                    | ✓        | ✓              | ✓                   | ✓ (no thumbnails when 1 image) | —                                  | —                            | ✓ image fallback                     |
| `VariantSelector`                   | ✓        | ✓              | ✓                   | ✓ unavailable options          | ✓ (during add)                     | ✓ missing selection          | ✓ available/limited status           |
| `ProductPurchasePanel`              | ✓        | ✓              | ✓                   | ✓ all out of stock / pending   | ✓                                  | ✓ action error               | ✓ "Added to cart." + cart link       |
| `QuantityControl`                   | ✓        | ✓              | ✓                   | ✓ decrease at 1; pending       | ✓                                  | ✓ stock limit                | ✓ updated quantity                   |
| `CartLineItem`                      | ✓        | ✓              | ✓                   | ✓ per control rules            | ✓                                  | ✓ invalid-line badge         | ✓ removed (row/empty state)          |
| `CartSummary`                       | ✓        | ✓              | ✓                   | ✓ blocked checkout             | —                                  | ✓ blocked explanation        | ✓ empty cart / zeros                 |
| `CheckoutForm`                      | ✓        | ✓              | ✓                   | ✓ submitting                   | ✓                                  | ✓ field errors + order alert | ✓ redirect to confirmation           |
| `Alert` / `EmptyState`              | ✓        | —              | linked actions only | —                              | —                                  | ✓ error tone                 | ✓ success/info tones                 |

### Content and Terminology Standards

- One term per concept across every page and in test assertions: **"Cart"** (not bag/basket),
  **"Add to Cart"**, **"Proceed to Checkout"**, **"Place Order"**, **"Cash on Delivery"**,
  **"Out of Stock"**, **"Help & Policies"**, **"Featured Products"**, **"Latest Collections"**,
  **"Shop by Category"**, **"No products found"**.
- Buttons use action verbs ("Add to Cart", "Remove", "Apply", "Try again"); links use
  destination labels ("View Cart", "Continue Shopping", "Back to Catalogue").
- Plain language: short sentences, no technical terms, no error codes, no "invalid input" jargon.
  Error messages state what happened and what to do next (for example "Only 2 of this item are
  available." or "Your cart is empty. Add a product before checking out.").
- Prices always render through `<Price>`/`formatMoney`, two decimals, store currency symbol
  (for example `£24.00`), with tabular numerals in totals. Order dates render through one shared
  formatter using the store locale (for example "20 December 2026").
- Required-field convention: the checkout intro states "All fields are required."; labels do not
  need asterisks but inputs carry `required`/`aria-required="true"` and the schema enforces them.
- Image alt text comes from the database for product/collection/hero images; decorative icons
  always have `aria-hidden="true"`; no image-only links.

## Accessibility Contract (WCAG 2.2 AA)

These rules apply to every component and route and are verified by axe checks plus the manual
checklist in `docs/accessibility-checklist.md`.

### Structure and Semantics

- Landmarks on every page: `header`, `nav aria-label="Primary"`, `main#main`, `footer`; the
  skip link is the first tabbable element and moves focus to `main` on activation.
- Exactly one visible `<h1>` per page. Heading levels are not skipped: homepage hero `h1` →
  section `h2` → product card `h3`; catalogue page `h1` → product card `h2`; product page `h1` →
  subsections `h2`; cart/checkout `h1` → summary/aside `h2`; confirmation `h1` → section `h2`s;
  Help `h1` → section `h2`s. Visually hidden headings are used only when needed to keep the
  outline logical.
- Lists are marked up as lists (`ul`/`ol`) for grids, cart lines, order items, chips, and error
  links. Definition lists (`dl`/`dt`/`dd`) are used for key/value summaries where appropriate.
- Forms use native controls with programmatically associated visible labels. Radio option groups
  use `<fieldset>` + `<legend>` (or `role="radiogroup"` only if native markup is impossible).
  ARIA is used for state (`aria-expanded`, `aria-controls`, `aria-describedby`, `aria-invalid`,
  `aria-current`, `aria-busy`, live regions) and never to replace native semantics.
- `lang="en"` on `<html>`; page titles are unique and descriptive; `noindex` on transactional
  pages does not affect accessibility.

### Keyboard and Focus

- Every interactive element is reachable and operable by keyboard alone in DOM order (no
  positive `tabIndex`). No keyboard trap exists, including in the mobile navigation.
- Focus-visible styling is global: `outline: 3px solid var(--color-focus); outline-offset: 2px;`
  applied via `:focus-visible` on links, buttons, inputs, selects, textareas, summaries, and
  radio labels (`:has(:focus-visible)`). It is never removed without an equivalent visible style.
  On brand-filled buttons, ensure the ring remains distinguishable from the page and button
  (offset + contrast tokens).
- Custom radio "buttons" keep the native radio in the accessibility tree (visually hidden with
  the label styled so the input remains focusable and its checked state is exposed). Arrow keys
  move within a radio group and Space selects, matching native behaviour.
- `MobileNav` toggle: Enter/Space opens/closes; Tab moves through the visible links; Escape closes
  and returns focus to the toggle; focus is never moved unexpectedly on open.
- `ProductGallery` thumbnails are buttons in a list; Tab reaches each, Enter/Space switches the
  image; the selected button exposes `aria-pressed="true"` (or `aria-current`). Focus stays on
  the activated thumbnail.
- `ErrorSummary` links move focus to the associated field when activated; after an invalid
  submission the summary is announced and focus moves to the first invalid field, which is then
  scrolled into view and clearly outlined. Focus does not jump back to the top afterwards.
- After removing the last cart line, focus moves to the empty-state heading container
  (`tabIndex={-1}`) so keyboard and screen-reader users are not stranded on a removed control;
  after quantity/removal updates that keep lines, focus remains on the activated control (or the
  nearest equivalent when it becomes disabled).
- Cart quantity pending states disable only the affected controls and restore focus on
  completion.

### Touch Targets and Pointer Use

- Every link, button, input, select, textarea, summary, radio label, and gallery thumbnail has an
  effective target of at least 44 × 44 CSS pixels. Inline text links inside paragraphs receive
  padding/min-height via the shared link style where needed without breaking text flow; standalone
  links use `inline-flex items-center min-h-11`.
- Header icon controls, mobile menu toggle, quantity buttons, remove buttons, and filter chips
  are spaced with at least `--spacing-xs` between adjacent targets.
- All functionality works with touch, mouse, and keyboard; no functionality depends on hover,
  drag, pinch, or a path-based gesture. Hover effects are enhancements only.

### Colour, Contrast, and Perception

- Text meets ≥ 4.5:1 for normal text and ≥ 3:1 for large text (≥ 24 px regular or ≥ 18.66 px
  bold). Interface boundaries (input borders, focus ring, selected controls, meaningful icons)
  meet ≥ 3:1 against adjacent colours. Token pairings are verified with a contrast checker before
  merge; any new pairing is added to a token-contrast test list.
- Meaning is never conveyed by colour alone: "Out of Stock", "Only N left in stock", "No longer
  available", validation errors, required states, selected options, and success notices include
  text and/or icons, in addition to colour.
- Text can be resized to 200% and reflow at 320 px without loss of content or horizontal page
  scrolling; no `maximum-scale=1` or `user-scalable=no` in the viewport metadata. Text spacing
  overrides (larger line/letter/word spacing) do not clip labels or buttons.

### Images, Media, and Motion

- Informative images (hero, collection preview, product images) use the stored descriptive alt
  text; decorative images and icons use `alt=""` or `aria-hidden="true"`. Images never contain
  essential text as the only format.
- Every `next/image` has known dimensions or a fixed aspect-ratio wrapper to prevent cumulative
  layout shift; broken images keep their space and show alt text/neutral background.
- `prefers-reduced-motion: reduce` disables transforms, smooth scrolling, spinner rotation (use a
  static ellipsis or pulsing-free text plus `aria-busy`), and all non-essential transitions. Motion
  is never required to understand or operate the store; no autoplaying carousels or video exist.

### Dynamic Content and Announcements

- One always-mounted polite live region (`role="status" aria-live="polite" aria-atomic="true"`)
  in the root layout receives announcements for cart count changes, add-to-cart confirmations
  (with cart link discovered adjacently in visible content), quantity updates, stock-limit and
  out-of-stock outcomes, and removals. Repeating the same message is re-announced by cycling text
  (clear then set on the next frame) or appending a zero-width space in a deterministic helper.
- The catalogue result count region (`aria-live="polite"`) announces the new count and active
  criteria after filter/search/sort updates; when results become zero, the no-results panel is
  also announced.
- Validation errors appear in an `ErrorSummary` with `role="alert"`; field-level messages are
  referenced by `aria-describedby` so focusing a field reads its hint and error. Order-level
  failures use a visible alert region announced immediately.
- Pending actions lasting more than 100 ms show visible progress text/spinner and set
  `aria-busy="true"` on the form/control; controls are disabled while pending.
- Focus management on route changes: Next.js route announcer plus unique page titles and an `h1`
  per page; in-page interactive updates never move focus without a user action except the
  documented validation and empty-cart cases.

## Viewport and Quality Verification

Automated Playwright checks run at **390 × 844** (mobile) and **1440 × 900** (desktop) for all
journeys, and layout checks run at **320, 375, 768, 1024, and 1440 px** for `/`, `/catalogue`,
a product details page, `/cart`, `/checkout`, `/order-confirmation/<reference>`, and `/help`.
Each route asserts:

- `document.documentElement.scrollWidth <= window.innerWidth` (no horizontal page scroll) at every
  test width, and no element overflows the viewport horizontally.
- Visible `h1` count is exactly 1; landmarks and skip link exist; heading order is logical.
- Every visible interactive element has a bounding box at least 44 × 44 px at mobile widths
  (accounting for the effective label/button target) and is keyboard focusable, not `tabindex`
  positive.
- Keyboard-only completion of: catalogue search/filter/sort → product → select size/colour →
  add to cart → cart quantity/remove → checkout → confirmation, plus help page navigation. Focus
  indicator is visible at each step.
- Axe scan with WCAG 2.2 AA tags reports zero critical or serious violations on every route and
  state (empty, error, no-results, invalid-line, out-of-stock, validation-error, order-failure,
  not-found).
- `prefers-reduced-motion` emulation disables transitions/transforms.
- Component tests cover rendering variants, accessible names, state classes, keyboard events,
  focus movement, and live-region text for `Button`, `MobileNav`, `ProductGallery`,
  `VariantSelector`, `ProductPurchasePanel`, `QuantityControl`, `CartSummary`, `ErrorSummary`,
  `CheckoutForm`, and `CatalogueControls`.

## UI Traceability

| Contract area                                | Requirements                                             | Success criteria |
| -------------------------------------------- | -------------------------------------------------------- | ---------------- |
| Tokens and consistent visual system          | FR-061, Constitution VI                                  | —                |
| Responsive grid, breakpoints, reflow         | FR-013, FR-052                                           | SC-006           |
| Touch targets and keyboard operation         | FR-053, FR-054                                           | SC-007           |
| Semantics, alt text, contrast, announcements | FR-055 to FR-058                                         | SC-007           |
| Motion, progress feedback, performance       | FR-059, FR-060, FR-062                                   | SC-008           |
| Component states and error/empty messaging   | FR-006, FR-020, FR-025 to FR-039, FR-043, FR-045, FR-047 | SC-009, SC-010   |
