# CRM-059 — Flat template library and DEV preview

- Status: IN_REVIEW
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
- Checks: CI [47071634259](https://github.com/ThunderKhan/crm-vsph/actions/runs/47071634259) at 67fece0: backend, focused/full frontend unit tests, build, fixture exclusion, scoped/full lint gates and new browser suite PASS. Existing contact browser suite FAIL (87 passed, 1 failed): exact-text locator for updated template subject. New responsive cell markup concatenated the mobile label and subject in the same element. Isolate each field value in its own element; add create/update subject assertions to the new browser suite; preserve existing failing assertion unchanged. Fresh CI [47073458639](https://github.com/ThunderKhan/crm-vsph/actions/runs/47073458639) SUCCESS on ebafdcc (both jobs, all required steps). Local runtime NOT RUN.
- Acceptance evidence: New library and legacy browser checks passed on ebafdcc. Maintainer explicitly authorized next slice; visual inspection and independent review remain pending.
- Independent review: Pending
- Integration: Pending

## Handoff
- Next authorized action: Maintainer accepted green CI as prerequisite for CRM-060. Retain IN_REVIEW until visual/independent review and integration.
- Updated: 2026-12-03
