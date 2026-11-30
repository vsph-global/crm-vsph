# CRM-004 — Contact email attachments

- Status: IN_REVIEW
- Feature/spec: user-approved contact email composer attachments (2026-11-30)
- Blocked by: None
- Owner/session: ChatGPT implementation session
- Branch/base revision: feat/contact-links-email-attachments / b375a2974224c9e492bac54fbbd9f09ec0e6de2d
- Risk: High (email delivery and untrusted file input)

## Objective
Attach local files to a contact email by drag-and-drop or file picker without persistent CRM file storage.

## Required reading
AGENTS.md, ENGINEERING.md, STATE.md, PRODUCT.md, design guidance, contact composer, existing campaign attachment flow, email routes/controller/service and tests. Skills: to-tickets, React best practices, API design principles, verification-before-completion.

## Scope
Accessible file picker and drop target; file names/sizes/removal and clear errors. Keep File objects in the draft until send, encode only at send, forward bounded validated inline content via existing Resend transport. Initial policy: up to five files, 10 MiB each and 10 MiB combined, below existing 25 MB JSON request limit; no remote URLs, storage, DB persistence or attachment-content logging. Preserve both template and custom email behavior, sender rules, permission checks, pending/retry and timeline semantics.

## Out of scope
Campaign changes, new file storage, email timeline logging, production sending or changes to sender permissions.

## Acceptance criteria
- [ ] Multiple local files can be selected/dropped, displayed, removed and sent with template or custom email.
- [ ] Invalid payloads, unsafe names, empty/malformed or oversized files and excess count are rejected client/server as applicable; failure retains draft; successful send clears it.
- [ ] Existing authenticated CONTACTS CREATE gate remains; provider errors do not expose attachment content; no real email is sent during testing.
- [ ] Mocked provider and browser regressions, existing tests, build and lint pass.

## Verification plan
Backend npm test with mocked fetch, no live delivery; frontend contact suites, scoped lint, build and isolated browser interaction checks. Independent review of resource bounds and provider request shape. Rollback by reverting this feature; no migration.

## Evidence and review
- Baseline: b375a2974224c9e492bac54fbbd9f09ec0e6de2d
- Implementation: c7cdc6716c64196f41d985857381436f1665314f; source diff inspected.
- PASS: Node 22.16.0 `node --test backend/tests/email-attachments.test.js frontend/tests/contact-email-attachments.test.mjs` in isolated sandbox; all four copied source/test blob hashes matched the committed GitHub blobs, 5/5 tests passed. No provider requests or credentials used.
- Mock transport test and Playwright picker/drop/retry regression authored but NOT RUN. Full build/lint/browser/backend suites NOT RUN — git ls-remote failed with Could not resolve host: github.com. Independent review pending.
- Independent review: Pending

## Handoff
Next authorized action: fetch the branch locally and execute full regression gates; review provider transport and UI. Remains IN_PROGRESS until initial integration checks are recorded. Updated: 2026-11-30.

## Developer-reported local verification (2026-11-30)

At the prior branch revision (developer did not print HEAD): backend npm test 64 passed, 5 database-dependent tests skipped, 0 failed; frontend workspace 15/15, preview 13/13 and motion 9/9 passed. Scoped lint failed on intentional ASCII-control regex in emailAttachments.js (no-control-regex); replaced with equivalent character-code checks and added exhaustive control-character regression coverage. Fresh post-fix lint/tests, frontend build result, browser and isolated database integration remain pending. Independent review pending.

## Windows build correction (2026-11-30)
Developer-reported at 4cfeb29: scoped lint passed; contact workspace 16/16 passed. Vite production build failed with MISSING_EXPORT: extensionless EmailAttachments component import resolved the similarly named .js utility on Windows. Renamed the utility to emailAttachmentUtils.js, updated all three known consumers and made the JSX component import explicit. Utility implementation unchanged. Browser suite BLOCKED locally: Playwright executable absent; use the existing CI-pinned @playwright/test@1.56.1 no-save/no-lock setup and install Chromium. Post-fix lint, build, tests, browser, DB integration and independent review pending.

## Development preview follow-up (2026-11-30)
User requested authentication-free local visual review. Extended existing Vite-only /dev/contact-preview, using live Contacts and composer components, synthetic in-memory API and no real backend calls. Preview toolbar shows actual internal app route and switches to canonical contact-code paths; URL supports contact_code, view=list and legacy=1; preserves older scenario and opportunity tab parameters. Layout recognizes canonical contact paths to preserve document scrolling. Simulated send validates inline attachments, does not retain file content or send externally. New fixture/browser regressions authored; runtime tests pending developer execution. No auth bypass in production.

## Local verification and user review (2026-11-30)
Developer logs at 4983dfc: scoped lint PASS, workspace 16/16 PASS, Vite build PASS (783.90 kB JS chunk warning), browser 21/21 PASS including picker/drop/remove/retry; Playwright installed with CI-pinned no-save/no-lock command. Prior backend 64 passed / 5 skipped (including isolated DB suite). Developer then pulled 3179771, started Vite and visually approved the preview with request for more attachment motion. Latest 3179771 route/fixture regressions not rerun in the provided output; no real delivery or DB integration verified.

## Attachment microinteraction follow-up
User authorized scoped polish on the same branch. Added interruptible drag-state icon and copy, bounded storage-capacity meter (not an upload progress indicator), stable row IDs, short entry/exit transitions, immediate draft removal independent of exit animation, accessible status announcements and focus restoration; reduced-motion bypasses movement. No provider, schema, permission, attachment limits, dependencies or API changes. Motion skill references: better-motion and animation-performance; verification-before-completion. Official Resend email API supports inline base64; provider dashboard may retain attachments. Latest lint/build/browser regression not executed in connector; independent review and isolated DB checks pending.

## Release review evidence (2026-11-30)
Developer-reported at 43c827b (pull output confirms revision): scoped contact lint PASS, contact workspace 16/16 PASS, contact preview 14/14 PASS, Vite production build PASS (815.91 kB minified JS chunk warning), contact browser 23/23 PASS including canonical/legacy link and attachment motion regressions. Earlier developer-reported backend 64 passed, 5 skipped and contact motion unit 9/9 passed; no backend or motion utility changes since those checks. User accepted the preview and authorized PR preparation. Independent review and isolated DB regression remain pending; actual Resend inbox delivery not tested. Existing dashboard-release-validation PR workflow runs locked-dependency build, contact/browser regressions and full backend tests with isolated MySQL. No production database action or real email performed. Next: open upstream PR; require CI and review before merge/deployment.
