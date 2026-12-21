<!--
Sync Impact Report
==================
Version change: unversioned scaffold → 1.0.0 (initial adoption)
Modified principles: none (the previous file contained only unfilled template placeholders)
Added principles:
  I. User-First Design & Simple Navigation
  II. Responsive Design for Mobile, Tablet & Desktop
  III. Clean, Maintainable & Reusable Code
  IV. Accessibility & Usability Standards
  V. Secure Handling of User Data
  VI. Consistent UI/UX & Visual Design
  VII. Performance & Fast Loading
  VIII. Test-Driven Development (NON-NEGOTIABLE)
  IX. Spec-Driven Development
  X. Approved Specifications & Acceptance Criteria Are Binding
Added sections:
  - Development & Code Quality Standards
  - Testing & Quality Gates
  - Governance (authority, amendments, versioning, compliance review)
Removed sections: none
Deferred TODOs: none
-->

# Fashion E-Commerce Website Constitution

## Core Principles

### I. User-First Design & Simple Navigation

Every page and purchase flow MUST prioritize the shopper's needs over visual novelty. A
first-time visitor MUST be able to find a product, understand it, and complete checkout
without instructions.

- The primary journeys — browse, search, view product, add to cart, and checkout — MUST be
  reachable from the home page in no more than three clicks.
- Every page MUST expose the same global navigation: a header with logo, search, and cart;
  category links; and a footer with help and policy links.
- A product page MUST show name, price, available sizes and colors, stock status, shipping
  and return summary, and one clearly dominant action: Add to Cart.
- Cart and checkout MUST show an itemized summary with quantities, prices, discounts,
  shipping, and the final total before order submission.
- Order submission and other irreversible actions MUST require explicit confirmation.
- Error and empty states MUST state in plain language what happened and what the shopper can
  do next. Raw codes and technical jargon are prohibited in customer-facing messages.
- Promotional overlays MUST NOT block browsing, search, or checkout.

**Rationale**: Shoppers abandon stores that feel confusing or pushy. Predictable, simple
paths reduce friction for beginners and lower support requests.

### II. Responsive Design for Mobile, Tablet & Desktop

Every feature MUST work on mobile, tablet, and desktop as part of its definition, not as a
later enhancement. Mobile is the primary design target.

- Supported viewports MUST include at least mobile (320–767 px), tablet (768–1023 px), and
  desktop (1024 px and wider).
- Styles MUST be authored mobile-first and progressively enhanced for larger viewports.
- No supported viewport may introduce horizontal scrolling, except for intentionally
  scrollable galleries or data tables.
- Touch targets MUST be at least 44 × 44 CSS pixels with adequate spacing on touch
  viewports.
- Images and media MUST be fluid, preserve their aspect ratio, and never overflow their
  containers.
- Navigation MUST remain complete and operable on small screens, for example through a
  collapsible menu that works with both keyboard and touch.
- Every feature MUST be checked at representative mobile, tablet, and desktop widths before
  merge.

**Rationale**: Fashion shoppers browse mostly on phones. A feature that fails on small
screens is incomplete, regardless of how well it works on a desktop.

### III. Clean, Maintainable & Reusable Code

Code MUST be easy for a beginner to read, change, and reuse. Clarity takes priority over
cleverness.

- Functions, components, and modules MUST have one clear responsibility and descriptive
  names.
- UI patterns or business rules repeated three or more times MUST be extracted into a shared
  component, hook, or utility.
- Styling MUST use shared design tokens for color, typography, spacing, radii, and
  breakpoints. Hard-coded values are prohibited outside the token definitions.
- Dead code, commented-out blocks, and unexplained magic numbers MUST NOT be committed. A
  TODO MUST name the task or issue that tracks it.
- New dependencies MUST be justified in the feature plan, actively maintained,
  license-compatible, and free of known vulnerabilities. A library MUST NOT be added for
  behavior that a few clear lines can provide.
- Secrets, credentials, and environment-specific settings MUST live in environment variables
  and MUST NEVER be committed to the repository.
- Reviewers MUST verify these rules before approving a change.

**Rationale**: Beginners benefit most from predictable structure and small pieces they can
fully understand. Reuse shrinks the surface area for bugs.

### IV. Accessibility & Usability Standards

The store MUST be usable by people with disabilities and MUST meet WCAG 2.2 Level AA as its
minimum baseline.

- Pages MUST use semantic HTML: landmarks (header, nav, main, footer), one logical heading
  hierarchy, and native form controls with programmatically associated labels. ARIA MUST be
  used only when native semantics cannot express the intent.
- Every interactive element MUST be reachable and operable by keyboard alone, in a logical
  order, with a visible focus indicator that is never removed without an equivalent
  replacement.
- Color MUST NOT be the only way to convey meaning; errors, stock status, sale prices, and
  size availability MUST also use text, icons, or patterns.
- Text and interface components MUST meet WCAG AA contrast: at least 4.5:1 for normal text
  and 3:1 for large text and meaningful non-text elements.
- Informative images MUST have meaningful alternative text describing the product or
  purpose; purely decorative images MUST use empty alt text.
- Forms MUST provide visible labels, inline error messages linked to the relevant field, and
  instructions placed before the field they describe. Checkout MUST be completable with a
  keyboard and a screen reader alone.
- Motion MUST respect the `prefers-reduced-motion` setting. Auto-playing carousels or video
  MUST provide pause controls and MUST NOT be the only way to access content.
- Automated accessibility checks and a manual keyboard review MUST be completed for every
  feature.

**Rationale**: Accessible commerce widens the customer base, meets legal expectations in
many markets, and makes the store easier for everyone to use.

### V. Secure Handling of User Data

Personal and payment data MUST be collected only when necessary, protected at every stage,
and treated as the project's highest-value asset.

- Only data required to fulfil an order or operate an account MUST be collected. Each
  collected field MUST be justified in the feature specification, and data MUST be deleted
  or anonymized when its retention period ends.
- Card numbers and security codes MUST NEVER be stored, processed, or logged on project
  servers. Payments MUST be delegated to a PCI-compliant provider using hosted fields or
  tokenization.
- All traffic MUST be served over HTTPS with TLS. Session cookies MUST be `HttpOnly`,
  `Secure`, and `SameSite`.
- All input MUST be validated and sanitized on the server. Output MUST be escaped to prevent
  cross-site scripting, and data access MUST use parameterized queries or an ORM.
- Passwords, where used, MUST be hashed with a modern adaptive algorithm such as bcrypt or
  Argon2. Plaintext or reversibly encrypted passwords are prohibited.
- Secrets and API keys MUST be stored in environment variables or a secret manager. `.env`
  files MUST be gitignored, and `.env.example` MUST document every required variable.
- Authentication and checkout endpoints MUST be rate-limited. Error messages MUST NOT reveal
  whether an account or email address exists.
- Logs MUST NOT contain personal data, passwords, tokens, or payment details.
- Dependency and secret vulnerability scans MUST pass before release.

**Rationale**: Trust is the foundation of an online store. A single data leak destroys
customer confidence and creates legal liability.

### VI. Consistent UI/UX & Visual Design

Every screen MUST feel like part of one store. Visual and interaction decisions MUST come
from a shared design system, never from per-page improvisation.

- A single source of truth MUST define design tokens for color, typography, spacing, radii,
  shadows, and breakpoints. Components MUST consume tokens instead of raw values.
- Repeated elements MUST be shared components with defined variants: buttons (primary,
  secondary, ghost), form fields, product cards, modals, and notifications.
- Interactive components MUST define all relevant states: default, hover, focus-visible,
  active, disabled, loading, empty, error, and success.
- Terminology, formatting, and tone MUST be consistent across the store: one name per concept
  (for example, "Shopping Bag" everywhere), one price and currency format, and one date
  format.
- Every user action MUST produce visible feedback. Loading indicators MUST appear for
  operations that take longer than 100 ms, and state changes MUST be announced to assistive
  technology where relevant.
- Pages MUST share the same header, footer, navigation, spacing rhythm, and layout grid.
- Any deviation from tokens or shared components MUST be approved in the feature
  specification and documented in the plan.

**Rationale**: Consistency builds familiarity and trust, lowers cognitive load for shoppers,
and keeps the codebase visually coherent as it grows.

### VII. Performance & Fast Loading

Speed is a product feature. Every page MUST meet the project's performance budgets before
release.

- Key pages MUST meet these Core Web Vitals targets at the 75th percentile: LCP ≤ 2.5 s,
  INP ≤ 200 ms, and CLS ≤ 0.1. Until field data is available, Lighthouse mobile lab audits
  MUST meet the equivalent "good" thresholds.
- Initial JavaScript for any route MUST NOT exceed 150 KB compressed.
- Total initial transfer for a product listing or product detail page MUST NOT exceed 1 MB
  compressed. Justified overrides MUST be recorded in the plan.
- Images MUST be served in modern formats (WebP or AVIF), include width and height or an
  aspect ratio to prevent layout shift, eager-load the largest contentful image, and
  lazy-load images below the fold.
- Fonts MUST be limited to the weights actually used, self-hosted where possible, and
  declared with `font-display: swap`.
- Third-party scripts (analytics, pixels, chat) MUST be justified in the plan, deferred or
  loaded after the main content, gated by consent where required, and counted against the
  budgets.
- Routes MUST be code-split, and static assets MUST use content-hashed filenames with
  long-lived cache headers.
- Performance budgets MUST be verified in the quality gates. Regressions MUST be fixed or
  explicitly approved with a recorded rationale.

**Rationale**: Most shoppers arrive on mobile networks. Fast pages improve conversion,
reduce bounce, and support search visibility.

### VIII. Test-Driven Development (NON-NEGOTIABLE)

All production behavior MUST be driven by automated tests written first. The
Red–Green–Refactor cycle is mandatory for business logic, stateful components, API behavior,
and every bug fix.

- **Red**: Write a failing test that expresses the requirement or acceptance criterion, run
  it, and confirm it fails for the expected reason before writing production code.
- **Green**: Write the simplest code that makes the test pass. Do not add behavior the test
  does not require.
- **Refactor**: Improve names, remove duplication, and simplify code while all tests remain
  green.
- Every bug fix MUST start with a regression test that reproduces the defect.
- Tests MUST be deterministic and isolated: no dependence on production services, real-time
  delays, or execution order. External services MUST be mocked or stubbed at the boundary.
- Every acceptance scenario in the specification MUST map to at least one automated test,
  and tests MUST be named for the behavior they verify.
- Coverage is a diagnostic, not a target. Cart, pricing, checkout, authentication, and
  data-access logic MUST be covered by meaningful assertions.
- A task may skip TDD only when it changes documentation, configuration, or throwaway
  prototypes, and the exception MUST be recorded in the task. Shipping behavior has no
  exception.
- The full test suite MUST pass in continuous integration before any merge.

**Rationale**: Tests written first prove they can fail and become the safety net that lets
beginners change code with confidence.

### IX. Spec-Driven Development

Approved specifications — not verbal requests or assumptions — are the source of truth for
what the project builds. Every feature MUST begin with a specification before it is planned,
broken into tasks, or implemented.

- The workflow order is fixed: specify, clarify, plan, tasks, then implement. A phase MUST
  NOT begin until the previous artifact is reviewed and approved, or the skip is explicitly
  recorded.
- Specifications MUST describe what the user needs and why: prioritized user stories,
  functional requirements, acceptance scenarios in Given/When/Then form, measurable success
  criteria, and explicit out-of-scope items. Implementation details belong in the plan, not
  the specification.
- Open questions MUST be resolved through clarification or recorded as explicit assumptions
  before planning starts.
- Each feature MUST live in its own numbered directory under `specs/`, containing its
  specification, plan, tasks, and supporting research, data model, and contracts as needed.
- When implementation reveals that a requirement is wrong, missing, or ambiguous, the
  specification MUST be updated and re-approved before the code is changed. Code MUST NOT
  silently diverge from the specification.

**Rationale**: Written specifications keep beginners and reviewers aligned, make decisions
traceable, and prevent expensive rework.

### X. Approved Specifications & Acceptance Criteria Are Binding

No implementation is complete, and no change may be merged, unless it satisfies the approved
specification and its acceptance criteria.

- Implementation MUST NOT start until the affected specification and plan are approved.
  Unapproved ideas belong in the backlog.
- Every change MUST trace to a requirement in the active specification and to a task derived
  from it. Unrequested behavior is scope creep and MUST be rejected or sent through
  specification review first.
- Acceptance criteria MUST be observable and testable. A criterion that cannot be verified by
  a test or a documented manual check MUST be rewritten before implementation.
- A task is complete only when its mapped acceptance scenarios pass, tests are green, quality
  gates pass, and documentation is updated.
- Reviewers MUST confirm the trace from acceptance criteria to tests to implementation before
  approving a change.
- Any deviation from an approved specification MUST be documented, justified in the plan, and
  approved by a maintainer before merge.
- Incomplete or placeholder implementations MUST NOT be merged as finished work. Features
  hidden behind a flag MUST specify and test the flag-off behavior.

**Rationale**: Traceability turns the specification into an enforceable contract and keeps
the product predictable for users and maintainers.

## Development & Code Quality Standards

### Technology & Architecture

- Technology choices (language, framework, database, hosting) MUST be recorded in the feature
  plan and summarized in the README. Once adopted, a choice changes only through an approved
  plan amendment.
- Prefer mainstream, well-documented tools with active communities and long-term support.
  This is a beginner-friendly codebase first; clarity beats novelty.
- Architecture MUST be modular, with clear boundaries between UI, domain logic, and data
  access. Business rules (pricing, discounts, stock, tax, shipping) MUST live in
  framework-independent modules that can be unit tested.
- Speculative abstraction is prohibited: the simplest design that satisfies the current
  specification wins. Added complexity MUST be justified in the plan's complexity tracking.

### Development Workflow

- Local setup MUST follow a single documented path in the README, and required runtime and tool
  versions MUST be pinned in the repository.
- One feature per branch, named after its specification directory (for example,
  `001-product-search`).
- Commits MUST be small, focused, and use Conventional Commits prefixes such as `feat`,
  `fix`, `test`, `docs`, `refactor`, `perf`, and `chore`.
- The main branch MUST stay releasable at all times. Changes enter only through pull requests
  that pass every quality gate.
- Every pull request MUST state the linked specification and tasks, what changed and why, how
  it was tested, and any deviations or risks. At least one maintainer approval is required;
  for solo work, the author MUST complete a documented self-review against the Definition of
  Done.
- Secrets, `.env` files, personal data, build output, and dependency directories MUST NOT be
  committed.

### Code Quality Rules

- Automated formatting, linting, and type checking (where the stack supports it) MUST be
  configured before feature work begins and MUST pass in continuous integration with zero new
  warnings.
- Code MUST be self-documenting: descriptive names, short functions, explicit data flow, and
  early returns over deep nesting.
- Errors MUST be handled at the boundary where they can be acted on. Errors MUST NOT be
  silently swallowed, and customer-facing messages MUST NOT expose stack traces or internal
  details.
- Comments MUST explain why, not what. Non-obvious public functions and components MUST have a
  concise doc comment describing purpose, inputs, and side effects.
- Prefer composition over inheritance, pure functions for calculations, and immutable data
  where practical.
- Refactoring MUST be covered by existing tests and kept separate from behavior changes in its
  own commit or pull request where practical.

### Documentation Requirements

- `README.md` MUST cover project purpose, prerequisites, local setup, environment variables,
  how to run tests and quality checks, project structure, and links to specifications. It MUST
  be updated in the same change that alters setup steps or commands.
- Every feature MUST keep its `specs/NNN-feature-name/` artifacts current: `spec.md`,
  `plan.md`, `tasks.md`, and where applicable `research.md`, `data-model.md`, `contracts/`,
  and `quickstart.md`.
- `.env.example` MUST list every environment variable with a description and a safe
  placeholder value, updated in the same pull request that introduces the variable.
- The design system (tokens and shared components) MUST be documented in the repository, for
  example in `docs/design-system.md` or a generated component catalog.
- Significant technical or UX decisions MUST record context, options considered, decision,
  and consequences in the plan or in a decision record under `docs/decisions/`.
- Documentation MUST be written in plain language. Outdated documentation is a defect and
  MUST be fixed before the related task is marked done.

## Testing & Quality Gates

### Test Levels

- **Unit tests** MUST cover pure logic, validation, pricing and cart calculations, and
  conditional component behavior. They MUST run fast and use no network.
- **Integration tests** MUST cover API endpoints, data access, form submission, and module
  interactions, including failure paths.
- **End-to-end tests** MUST cover the critical shopper journeys: browse and search, view a
  product, manage the cart, and complete checkout. They MUST run at a mobile and a desktop
  viewport.
- **Accessibility tests** MUST combine automated checks (for example, axe) with a manual
  keyboard and screen-reader checklist for each feature.
- **Performance checks** MUST run Lighthouse against the key pages and compare results with
  the budgets in Principle VII.
- **Visual regression tests** SHOULD cover shared components and design-system pages so that
  unintended visual changes are caught in review.
- Tests MUST use generated or fixture data and MUST NEVER depend on production data.

### Continuous Integration Gates

A pull request MUST pass every gate below before merge, in this order:

1. **Specification traceability**: changed behavior maps to an approved requirement and
   acceptance criterion, and out-of-scope changes are absent.
2. **Static checks**: formatting, linting, and type checking pass.
3. **Unit and integration tests**: all pass, including new tests for new behavior.
4. **End-to-end tests**: critical journeys pass at mobile and desktop viewports.
5. **Accessibility**: automated checks report no critical or serious violations, and the
   manual checklist is complete.
6. **Performance**: measured pages meet the Principle VII budgets.
7. **Security**: secret scanning and dependency vulnerability scanning pass.
8. **Documentation**: README, `.env.example`, and specification artifacts are updated.
9. **Review**: at least one approval is recorded and the Definition of Done is confirmed.

### Definition of Done

A task or feature is done only when:

- Every mapped acceptance scenario passes and has automated test evidence.
- Code complies with Principles III and VI and with the code quality rules.
- Layouts are verified on mobile, tablet, and desktop viewports.
- Accessibility checks pass, including manual keyboard verification.
- No performance budget is exceeded, and no new security issue is introduced.
- Any new user input, authentication, or stored data has received a security review.
- Documentation and `.env.example` are current, and the test suite has no skipped tests
  without a linked issue.
- The change is reviewed and approved under Governance.

## Governance

- **Authority**: This constitution supersedes conflicting local practices, habits, and ad hoc
  instructions. When a specification, plan, task, or pull request conflicts with it, the
  constitution prevails.
- **Amendment procedure**: Amendments MUST be proposed as a pull request that edits this file
  and states the motivation, the affected principles and sections, and the impact on existing
  specifications and code. The change MUST be approved by the project maintainer(s) (for a
  solo project, the owner records an explicit approval decision) and MUST include a migration
  note when existing work is affected.
- **Versioning policy**: The constitution uses semantic versioning. MAJOR increments for
  backward-incompatible governance changes, including removing or redefining a principle.
  MINOR increments for a new principle or section, or materially expanded guidance. PATCH
  increments for clarifications, wording fixes, and other non-semantic refinements. The
  version line records the version, ratification date, and last amendment date as YYYY-MM-DD.
- **Compliance review**: Every specification, plan, and task list MUST include a Constitution
  Check that confirms compliance or records justified exceptions. Reviewers MUST verify
  constitution compliance during code review and before release. Non-compliant work MUST NOT
  be merged until it is corrected or an exception is approved and documented in the plan.
- **Exceptions**: A deviation from the constitution MUST be limited in scope, justified with
  the simpler alternative explained in the plan, approved by a maintainer, and revisited at
  the next amendment cycle. Security, accessibility, and TDD principles have no silent
  exceptions.
- **Onboarding**: Every contributor MUST read this constitution and the README before
  starting work.

**Version**: 1.0.0 | **Ratified**: 2026-12-20 | **Last Amended**: 2026-12-20
