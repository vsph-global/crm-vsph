# CRM-059 — Flat template library and DEV preview

- Status: IN_PROGRESS
- Feature/spec: [Email template redesign](../email-templates-redesign.md)
- Blocked by: None
- Owner/session: Email template implementation session
- Branch/base revision: feat/email-templates-redesign / cdbaca158ff28deaaf966a86395e29d501f4a55d
- Risk: Standard

## Objective
Flat template library and DEV preview as an independently verifiable outcome.

## Required reading
- [AGENTS.md](../../AGENTS.md)
- [ENGINEERING.md](../../ENGINEERING.md)
- [STATE.md](../../STATE.md)
- [PRODUCT.md](../../PRODUCT.md), [DESIGN.md](../../DESIGN.md), [CRM design](../../frontend/DESIGN.md)
- [Feature specification](../email-templates-redesign.md), relevant source and existing tests; select relevant vendored skills per AGENTS.

## Scope
Flat #F8FAFC library; name and subject search, name/date sorting, default filter, compact permission-aware actions, existing create/edit/delete and variable reference. Mount real UI on isolated populated DEV route.

## Out of scope
No backend, migration, recipient rendering, draft persistence or email HTML redesign.

## Acceptance criteria
- [ ] Computed canvas and no cards.
- [ ] search/sort/default.
- [ ] empty/error/retry.
- [ ] existing CRUD and dirty guard.
- [ ] viewer hides writes.
- [ ] responsive and reduced motion.
- [ ] fixture adapter cannot reach backend.
- [ ] production excludes preview.

## Verification plan
Node 22; frontend focused node tests, scoped lint, build, Playwright isolated fixture and existing relevant regressions. Backend full tests and isolated populated/empty DB migration tests where affected. Keyboard, reduced motion and visual checks. Record actual results; rollback by scoped revert, preserve additive schema where needed until separately reviewed.

## Evidence and review
- Baseline: cdbaca158ff28deaaf966a86395e29d501f4a55d
- Checks: NOT RUN locally (GitHub DNS blocked); branch CI configured; fresh run pending.
- Acceptance evidence: Flat library, isolated fixture, regression tests authored; pending CI and visual inspection.
- Independent review: Pending
- Integration: Pending

## Handoff
- Next authorized action: Verify first-slice CI, maintainer preview and independent review; no further ticket authorized.
- Updated: 2026-12-03
