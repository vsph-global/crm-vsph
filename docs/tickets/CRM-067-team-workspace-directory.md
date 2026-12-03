# CRM-067 — Flat Team workspace and member directory

- Status: IN_REVIEW
- Feature/spec: [Team workspace redesign](../team-workspace-redesign.md)
- Blocked by: None
- Owner/session: Team workspace implementation session
- Branch/base revision: feat/team-workspace-redesign / c1ba89e410441495523825d1004b58c6cd645aa7
- Risk: Standard

## Objective
Flat Team workspace and member directory as an independently verifiable outcome.

## Required reading
- [AGENTS.md](../../AGENTS.md), [ENGINEERING.md](../../ENGINEERING.md), [STATE.md](../../STATE.md), [PRODUCT.md](../../PRODUCT.md), [DESIGN.md](../../DESIGN.md), [CRM design](../../frontend/DESIGN.md)
- [Specification](../team-workspace-redesign.md), relevant implementation and tests; task-relevant skills per AGENTS.

## Scope
Authorized admin opens flat Members default, retains all employee fields and operations; Work progress reachable. DEV preview with synthetic data only. Verify #F5F7FB, semantic directory, protected targets, existing actions, empty/error, desktop and contained phone scroll, CI and screenshots.

## Out of scope
No unrelated routes, API/schema changes, live email, production data or deployment. Search, adaptive reflow, new action menus, dialog redesign and metric semantics reserved for subsequent tickets.

## Acceptance criteria
- [ ] User-facing behavior described in scope is demonstrated.
- [ ] Existing authorization and data contracts preserved; negative and failure cases covered.
- [ ] Applicable regression, accessibility and responsive checks recorded.

## Verification plan
Node 22, focused frontend tests, scoped lint, production build and fixture exclusion, Playwright synthetic preview, existing full frontend checks and backend CI. Inspect screenshots; no production writes. Rollback by scoped revert.

## Evidence and review
- Baseline: c1ba89e410441495523825d1004b58c6cd645aa7
- Checks: [CI 47151275273](https://github.com/ThunderKhan/crm-vsph/actions/runs/47151275273) at f562d9d: frontend focused/full unit tests, build, fixture exclusion, scoped/full lint, contact and record-detail browser regressions PASS; Team Playwright 3 passed, 1 failed (substring selector matched both Send and Resend invitation); backend Prisma validation, isolated empty bootstrap, bootstrap guards, full backend regression PASS; populated upgrade gate FAILED (unreachable pre-squash commit reference). Corrections: exact accessible name in invitation test; use verified reachable pre-migration main ancestor 89aea604ab2572c6e6ab891d74082fa4684a0dc9 (email_template schema has no draft/status columns; bootstrap script exists), assert ancestry, retain populated migration assertions. Corrective [CI 47153734520](https://github.com/ThunderKhan/crm-vsph/actions/runs/47153734520) at 62e2db9 completed SUCCESS (frontend and backend jobs, including Team browser and populated migration gate). Local runtime unavailable.
- Acceptance evidence: Maintainer approved visual direction in chat; browser desktop/work/mobile screenshots generated, independent screenshot inspection pending.
- Independent review: Pending
- PR/integration evidence: Pending

## Handoff
- Next authorized action: Maintainer approved advancing to CRM-068 after verified green CI; independent review and screenshot inspection remain pending.
- Updated: 2026-12-03
