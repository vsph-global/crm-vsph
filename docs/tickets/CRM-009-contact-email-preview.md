# CRM-009 — Preview a contact email before sending

- Status: IN_PROGRESS
- Feature/spec: [Contact email preview](../contact-email-preview.md)
- Blocked by: None (CRM-004 attachment source integrated into main)
- Owner/session: ChatGPT implementation session
- Branch/base revision: feat/contact-email-preview / 49b0ed371325309a4dd41d99eeff7ba35792cb93 (original base 9ec46e9366707fa69fb5d659065ab08e866769e0)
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
- Source committed on fork branch; implementation at e9623f36d37c0aca59596cc2ed4966e6ad606472 followed by logo size bound and evidence update. Existing bundled PNG size is 1,210,955 bytes; preview now allows up to 2 MiB for that fixed asset only.
- PASS (isolated Node 22.16.0): `node --test tests/contact-email-preview.test.js`, 4/4. The renderer, test and email-render module copies matched remote Git blobs; `isEmail` was copied verbatim as an isolated dependency extract. No Prisma/HTTP or provider involved.
- PASS (isolated Chromium helper): exact preview document helper blob `38e3f36ccb8e3311d535ee6c513581578102097d`; synthetic 1,210,955-byte PNG response for fixed local asset, body styling, removed scripts/refresh/link/remote image, CSP meta, zero intercepted requests and page errors. Environment blocks HTTP navigation; used about:blank and mocked local fetch. This does not independently establish CSP network enforcement in the full app. A preliminary console-message assertion was unavailable in this environment.
- BLOCKED: direct Git checkout (github.com DNS resolution), full local application HTTP navigation. NOT RUN: full backend and isolated DB/HTTP suite, frontend lint/build/regression suites, full contact Playwright suite and independent review. No real delivery or production mutation.
- Acceptance evidence: pending.
- Independent review: F-01 through F-06 identified in read-only review of 0d04c10. Remediation source: bounded UTF-8 rendering and strict scalar validation (F-01/F-03); inert native HTML-root parser and safe default link styling (F-02/F-05); real HTTP preview/send test with mocked Resend and attachment payload (F-04); keyboard/race/viewport/reduced-motion browser regression and strict contact lint gate on PR (F-06).
- Local red/green evidence: old renderer 4 passed/3 failed with new cases; updated renderer 7/7 passed. Old Chromium helper lost body style with a comment containing a body tag; updated helper passed that case plus link underline, disabled navigation, synthetic logo, removed active content, and zero intercepted network requests. Verified against immutable commit 210482cf2250ef6b19181359a79127c8cd55af19: renderer blob e5ea7189aa814df44dbf97e6c0bf473b542c5f52, tests 086e474768ef65a48e279b2d887bfa0de73d7b2b, HTML helper 3750fe9a56f6922f31033f0f4199d9ce2ed6aad7 all match the local copies. Node 22.16.0, Chromium, synthetic input only.
- PASS: isolated controller/provider smoke (8/8 total including the 7 renderer tests). Executed the contact preview/send handler and sendMail/senderBlockedReason source excerpts with mocked Prisma and response objects, real attachment validation and intercepted fetch. Matched outgoing Resend JSON to preview for HTML and literal plain text, checked attachment preservation, preview no-store, zero provider calls on invalid drafts (400/413). No Express HTTP server, database or real provider involved.
- F-04 HTTP/DB and F-06 full application Playwright checks are authored but NOT RUN here. Final independent review and full verification pending.

- Synchronization: merged upstream PR #11 revision `49b0ed371325309a4dd41d99eeff7ba35792cb93` into the feature branch; renumbered from CRM-005 to CRM-009 to preserve existing ticket IDs. Integrated checks pending; prior evidence remains historical.

## Handoff
Run focused and full verification in isolated checkout; inspect desktop and mobile UI and negative authorization/resource-loading cases, record observed evidence before review. No PR, merge or deployment authorized by this ticket. Updated 2026-11-30.
