# CRM-003 — Readable contact links

- Status: IN_REVIEW
- Feature/spec: user-approved contact permalink improvement (2026-11-30)
- Blocked by: None
- Owner/session: ChatGPT implementation session
- Branch/base revision: feat/contact-links-email-attachments / b375a2974224c9e492bac54fbbd9f09ec0e6de2d
- Risk: High (tenant-scoped record lookup)

## Objective
Open a contact by its existing human-readable contact_code, while retaining UUID-backed relationships and existing links.

## Required reading
AGENTS.md, ENGINEERING.md, STATE.md, PRODUCT.md, design guidance, contact routes/controllers, preview fixtures, contact release records and tests. Skills: to-tickets, React best practices, API design principles, verification-before-completion.

## Scope
Canonical /v2/contacts/CON-000008 route; resolve exact unique contact code using existing authenticated VIEW and tenant/soft-delete filters. Preserve UUID-based writes, navigation, list pagination, opportunity tab query and old UUID links. No schema change.

## Out of scope
Other module URLs, identifier generation, authorization policy changes, contacts-list redesign, deployment.

## Acceptance criteria
- [x] Contact list and adjacent record navigation use readable links; direct/reloaded URL resolves the correct contact (preview/browser evidence).
- [x] Existing UUID deep links still work and canonicalize; tab changes and unsaved-draft protections remain intact (browser evidence).
- [ ] Unknown, deleted, unauthorized or cross-tenant code cannot disclose a contact.
- [ ] Existing contact tests and focused route regressions pass.

## Verification plan
Frontend build, scoped lint, contact workspace/preview/motion/browser tests; isolated backend contact DB tests including cross-tenant and deleted code lookup. Review source and diff. Rollback by reverting the scoped changes; old UUID links remain supported.

## Evidence and review
- Baseline: b375a2974224c9e492bac54fbbd9f09ec0e6de2d
- Implementation: a4965b247c46763904cb2a8734597b9f0aa03661; source diff inspected.
- Source implementation includes canonical path, UUID fallback, tenant/soft-delete lookup, preview fixture and DB regressions. 
- Runtime frontend build/lint/browser and backend DB suite: NOT RUN — fresh git ls-remote failed with Could not resolve host: github.com; remote connector cannot execute the application. Independent review pending.
- Independent review: Pending

## Handoff
Next authorized action: fetch the branch locally and verify the route and scoped lookup. Remains IN_PROGRESS until initial runtime checks are recorded. Updated: 2026-11-30.

## Developer-reported local verification (2026-11-30)

At the prior branch revision (developer did not print HEAD): backend npm test 64 passed, 5 database-dependent tests skipped, 0 failed; frontend workspace 15/15, preview 13/13 and motion 9/9 passed. Scoped lint failed on intentional ASCII-control regex in emailAttachments.js (no-control-regex); replaced with equivalent character-code checks and added exhaustive control-character regression coverage. Fresh post-fix lint/tests, frontend build result, browser and isolated database integration remain pending. Independent review pending.

## Development preview follow-up (2026-11-30)
User requested authentication-free local visual review. Extended existing Vite-only /dev/contact-preview, using live Contacts and composer components, synthetic in-memory API and no real backend calls. Preview toolbar shows actual internal app route and switches to canonical contact-code paths; URL supports contact_code, view=list and legacy=1; preserves older scenario and opportunity tab parameters. Layout recognizes canonical contact paths to preserve document scrolling. Simulated send validates inline attachments, does not retain file content or send externally. New fixture/browser regressions authored; runtime tests pending developer execution. No auth bypass in production.

## Local verification and user review (2026-11-30)
Developer logs at 4983dfc: scoped lint PASS, workspace 16/16 PASS, Vite build PASS (783.90 kB JS chunk warning), browser 21/21 PASS including picker/drop/remove/retry; Playwright installed with CI-pinned no-save/no-lock command. Prior backend 64 passed / 5 skipped (including isolated DB suite). Developer then pulled 3179771, started Vite and visually approved the preview with request for more attachment motion. Latest 3179771 route/fixture regressions not rerun in the provided output; no real delivery or DB integration verified.

## Release review evidence (2026-11-30)
Developer-reported at 43c827b (pull output confirms revision): scoped contact lint PASS, contact workspace 16/16 PASS, contact preview 14/14 PASS, Vite production build PASS (815.91 kB minified JS chunk warning), contact browser 23/23 PASS including canonical/legacy link and attachment motion regressions. Earlier developer-reported backend 64 passed, 5 skipped and contact motion unit 9/9 passed; no backend or motion utility changes since those checks. User accepted the preview and authorized PR preparation. Independent review and isolated DB regression remain pending; actual Resend inbox delivery not tested. Existing dashboard-release-validation PR workflow runs locked-dependency build, contact/browser regressions and full backend tests with isolated MySQL. No production database action or real email performed. Next: open upstream PR; require CI and review before merge/deployment.
