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
- [ ] Approved follow-up: Preview occupies the entire viewport, including loading/error; desktop envelope uses available width/height, mobile stays centered at maximum 375px, compact Compose returns with the same draft, and send/cancel remain reachable on narrow and short screens.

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

- User reported PR #12 merged; independently confirmed upstream squash commit `bd8d97873a876be86e59f7fbfa2f22be96361d0b`. CI run [46379106245](https://github.com/vsph-global/crm-vsph/actions/runs/46379106245): backend regression, isolated DB/Prisma, frontend model regression, production build and dashboard lint PASS; strict contact lint FAIL (`react-hooks/preserve-manual-memoization`, EmailPreview.jsx:11); all browser suites SKIPPED. Merge happened before these checks finished. Hosted behavior not verified.
- Corrective branch `fix/email-preview-memoization` from `bd8d97873a876be86e59f7fbfa2f22be96361d0b`: extract HTML and logo as scalar inputs so the memo callback and dependency list reference the same values; no lint suppression, sandbox or transport change. Extend existing browser regression to assert stable srcdoc after mobile viewport switch. Fresh lint/browser/full CI pending. Local checkout remains blocked by GitHub DNS.

- Corrective PR #13 squash merged at `6bd26d8b61ba03227ada875c6f646105b975c95e`; [CI 46380311933](https://github.com/vsph-global/crm-vsph/actions/runs/46380311933) independently verified SUCCESS, including strict contact lint, contact/browser suites, backend and DB gates. This is evidence for the previous layout only.
- Stakeholder feedback interpreted by user as full-screen preview, with implementation authorized. Branch `feat/contact-email-fullscreen` from `6bd26d8b61ba03227ada875c6f646105b975c95e`. Layout-only change; no React/API or delivery edits. A native-dialog Chromium harness with synthetic markup and relevant CSS demonstrated old desktop bounds 840×810 vs new 1280×900, iframe 718×378 vs 1204×459; 375px mobile envelope, 390×844 / 360×640 / 844×390 full-screen bounds, visible footer, no horizontal body overflow, compact width 560 on return. First layout experiment did not grow the iframe; flex scroll-body adjustment resolved it. This is isolated layout evidence, not full app testing.
- Added application-level Playwright regression for actual bounds, frame growth, stable sandboxed document, mobile sizing, footer visibility, no horizontal overflow and compact Compose return. NOT RUN locally: GitHub DNS prevents checkout; fresh CI and stakeholder visual confirmation pending.

- Fullscreen review FS-01–03 remediation: viewport-relative frame height floor and compact attachment rows, loading/error/retry bounds and long-template/five-attachment test coverage. Impeccable Operate/polish/audit/craft floor, anti-ui-slop, better-motion, review-animations and accessibility guidance consulted. Existing brand preserved; remove width animation (repeated iframe layout), keep indicators and press feedback with reduced-motion override, remove redundant stage border, constrain plain text line length, restore persistent Preview focus on retry. No changes to renderer, transport or permissions.
- Isolated Chromium synthetic harness: prior 280px vs polished 495px iframe at 1280×900 with five attachments; 1366×768, 2560×1440, 390×844, 320×568, 844×390 also passed height, no outer horizontal overflow, full bounds, footer and content/attachment scrolling checks. Loading/error geometry passed. First harness attempts needed correction for non-overflowing large viewport and Playwright cross-frame auto-scroll on narrow viewport; used explicit scrollIntoView in each context. Full app tests and visual verification pending; no local checkout due DNS; Impeccable launcher unavailable. Authored synthetic one-shot failure and long-template fixture plus Node and browser regressions.

## Handoff
Run full contact/browser and PR CI on the updated layout; confirm production preview without delivery and close CRM-009 only after acceptance. No PR, merge or deployment performed for this change. Updated 2026-11-30.
