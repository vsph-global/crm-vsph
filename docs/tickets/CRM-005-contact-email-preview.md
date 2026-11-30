# CRM-005 — Preview a contact email before sending

- Status: IN_PROGRESS
- Feature/spec: [Contact email preview](../contact-email-preview.md)
- Blocked by: None (CRM-004 attachment source integrated into main)
- Owner/session: ChatGPT implementation session
- Branch/base revision: feat/contact-email-preview / 9ec46e9366707fa69fb5d659065ab08e866769e0
- Risk: High (email rendering, tenant isolation, untrusted HTML)

## Objective
A BDE can inspect the outgoing personalized message, sender, recipient and attachment metadata without sending, then return to the same draft or send through the existing path.

## Required reading
AGENTS.md, ENGINEERING.md, STATE.md, PRODUCT.md, both DESIGN.md files, frontend tokens, ticket workflow, CRM-004, current contact/campaign composer and email controller, transport, route and tests. Relevant skills: to-tickets, interface-design, better-motion, React best practices, API design principles, security best practices, better-accessibility, test-driven-development, Playwright, verification-before-completion.

## Scope
One complete vertical slice: shared contact rendering, authenticated CONTACTS CREATE preview endpoint, same-modal preview and viewport controls, attachment metadata, local synthetic preview, tests, and evidence. Retain the current draft, sender rules, transport, permissions and timeline semantics.

## Out of scope
Campaign or template editor changes, actual test delivery, new dependencies, DB changes, persistent attachments, email-client-specific pixel equivalence.

## Acceptance criteria
- [ ] Preview displays server-resolved subject, sender, recipient and HTML or plain text; send uses the same renderer and unchanged attachment transport.
- [ ] Preview never calls Resend or uploads file bytes, preserves draft and files on mode changes, and provides loading/error/retry with stale requests ignored.
- [ ] Template lookup stays tenant-scoped; route uses CONTACTS CREATE; sandbox and deny-by-default resource policy contain HTML; known VSPH logo uses only the bundled local asset.
- [ ] Desktop/mobile preview, keyboard focus, reduced motion, and existing contact dialog behavior verified in browser.
- [ ] Backend and contact regression suites, scoped lint and Vite build pass.

## Verification plan
Backend npm test and isolated contact HTTP suite as applicable; frontend npm run test:contact-workspace, test:contact-preview, test:contact-motion, lint:contact, build, test:contact-browser using existing pinned runner. Review permissions and external-resource isolation; use synthetic data and mock transport only. Roll back via feature revert; no migration.

## Evidence and review
- Baseline: 9ec46e9366707fa69fb5d659065ab08e866769e0; upstream and fork main matched.
- Source changes prepared via GitHub connector. Direct local checkout BLOCKED: git ls-remote failed DNS resolution for github.com. Full suites, browser, lint, build and independent review NOT RUN; no production delivery or mutation.
- Acceptance evidence: pending.
- Independent review: pending.

## Handoff
Run focused and full verification in isolated checkout; inspect desktop and mobile UI and negative authorization/resource-loading cases, record observed evidence before review. No PR, merge or deployment authorized by this ticket. Updated 2026-11-30.
