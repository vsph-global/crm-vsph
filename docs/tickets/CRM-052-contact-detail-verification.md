# CRM-052 — Contact interaction parity and responsive verification

- Status: IN_REVIEW
- Feature/spec: [contact-detail-redesign.md](../contact-detail-redesign.md)
- Blocked by: None — CRM-051 automated checkpoint verified and maintainer authorized progression
- Owner/session: ChatGPT
- Branch/base revision: feat/contact-detail-redesign / e0db406
- Risk: Standard

## Required reading
AGENTS.md, ENGINEERING.md, STATE.md, DESIGN.md, frontend/DESIGN.md, feature specification and preview documentation.

## Scope and acceptance
- [x] Scoped browser regression at 360/768/1440/1920, keyboard, reduced motion, permissions, drafts, deep links and existing workflow tests passed.
- [x] Applicable automated checks and source-review evidence recorded; independent and visual review pending.

## Out of scope
Backend, schema, API, permissions changes, unrelated modules and deployment.

## Verification and handoff
Node 22, locked install, build, strict contact lint, unit/preview/motion and browser tests. Local GitHub DNS blocked; runtime NOT RUN. Await visual and independent review. No later ticket execution until authorized. Updated 2026-12-02.

## CRM-052 execution checkpoint
- Baseline 54a30da verified on feature branch; CI [46874868724](https://github.com/ThunderKhan/crm-vsph/actions/runs/46874868724) SUCCESS (299 tests). Existing test cases cover calls, notes, communication, DNC, email templates/attachments, failed writes, task updates, opportunity create/edit, relationships, record navigation, drafts, permissions, keyboard and reduced motion.
- Reviewed approved spec, ticket workflow, engineering/product/design rules and Playwright, accessibility, verification-before-completion skills. Compared pre-redesign properties against current source: retained existing field bindings and safe link helpers.
- Extend the four-width geometry cases to full, minimal and long scenarios; verify real column counts, sidebar geometry, no horizontal overflow, keyboard Home/End and focus. Add separate grouped-field/link/copy, empty-state, denied deep-link, failed-history/retry and mobile context-navigation regressions.
- Add deterministic opt-in DEV-only history fault injection and a fixture test. Sidebar View activity now moves focus to the selected Activity control so users do not remain at the bottom of a stacked mobile sidebar.
- Existing CI gates retained without skips, retries, forced clicks or increased timeouts. No backend/schema/API/auth/dependency changes. New revision verification pending; local browser and separate reviewer unavailable. Do not claim WCAG conformance. Rollback: revert CRM-052 commit only.
- Next action: confirm fresh full CI, then record evidence and obtain visual acceptance; CRM-053 remains blocked pending verification.

## CI selector correction — 2026-12-02
Run [46876931334](https://github.com/ThunderKhan/crm-vsph/actions/runs/46876931334) at c9da9aa: 70 frontend unit tests, production build, strict contact lint, full lint regression and backend job passed; 87/88 browser cases passed. The sole failure at line 2001 was a missing element caused by a parent-scoped Playwright has locator inside a property group. Use a relative button locator; retain disclosure, inert, value and focus assertions unchanged. No production code edits or weakened checks. Fresh push-triggered CI required; CRM-052 remains IN_PROGRESS until verified.

## Automated checkpoint verified
CI [46881377980](https://github.com/ThunderKhan/crm-vsph/actions/runs/46881377980) SUCCESS at `6710f871fc873a14b522be7bc5e5ac43a6edf555`; 32 workspace + 28 preview + 10 motion unit tests, 88 Chromium browser tests, 1 isolated DB + 146 backend tests, production build, strict contact lint and full lint regression gate passed. No unit test failures/skips; 51 unchanged legacy lint findings. All 12 full/minimal/long viewport combinations and grouped disclosure test passed. Maintainer authorized CRM-053. Keep IN_REVIEW; visual/independent approval outstanding.
