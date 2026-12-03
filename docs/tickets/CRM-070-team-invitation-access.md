# CRM-070 — Invitation and module access experience

- Status: IN_REVIEW
- Feature/spec: [Team workspace redesign](../team-workspace-redesign.md)
- Blocked by: CRM-069
- Owner/session: Team invitation/access implementation session
- Branch/base revision: feat/team-workspace-redesign / 24d920fc41eb4daad1bd7c08e70325b0b9290c87
- Risk: High

## Objective
Invitation and module access experience as an independently verifiable outcome.

## Required reading
- [AGENTS.md](../../AGENTS.md), [ENGINEERING.md](../../ENGINEERING.md), [STATE.md](../../STATE.md), [PRODUCT.md](../../PRODUCT.md), [DESIGN.md](../../DESIGN.md), [CRM design](../../frontend/DESIGN.md)
- [Specification](../team-workspace-redesign.md), relevant implementation and tests; task-relevant skills per AGENTS.

## Scope
Refine existing dialogs, preserve permission review, dirty guard, grants and server-authoritative save; controlled invitation transport and role regressions.

## Out of scope
No unrelated routes, API/schema changes, live email, production data or deployment. 

## Acceptance criteria
- [ ] Team-only flat dialogs and responsive permission matrix, labeled controls, live permission review and reduced motion.
- [ ] Admin/owner invitation role restrictions preserved; admin effective access distinguished from stored grants.
- [ ] Full, dashboard-only and explicit action grants (including existing empty action arrays) remain distinct; no change to grant toggle/payload semantics.
- [ ] Draft discard guard, single-submit lock, error retry, authoritative PATCH response and immediate reopen verified.
- [ ] Invitation receipt distinguishes creation from delivery failure, preserves development-only copy and cannot resend through submit.
- [ ] Synthetic-only desktop and mobile browser tests, focused unit tests, build/lint and backend CI; review evidence recorded.

## Verification plan
Node 22, focused frontend tests, scoped lint, production build and fixture exclusion, Playwright synthetic preview, existing full frontend checks and backend CI. Inspect screenshots; no production writes. Rollback by scoped revert.

## Evidence and review
- Baseline: 24d920fc41eb4daad1bd7c08e70325b0b9290c87
- Dependency: CRM-069 CI 47162119365 SUCCESS; maintainer authorized CRM-070.
- Checks: [CI 47171620651](https://github.com/ThunderKhan/crm-vsph/actions/runs/47171620651) at 50bb167 FAILED solely in the existing contact browser regression suite (86 passed, 2 failed). Focused/full unit tests, production build, fixture exclusion, scoped/full lint, Team browser tests, record-detail browser tests (34 passed), and all backend gates passed. Both failures are stale text expectations at contact-motion.browser.spec.mjs:1758 and :1781; the actual grant counts matched the new numerator/denominator review. Corrected both assertions to check the live status region for exact module and action totals. All subsequent behavioral assertions remain unchanged. Corrective [CI 47175183990](https://github.com/ThunderKhan/crm-vsph/actions/runs/47175183990) at 7356bc5 completed SUCCESS; local runtime unavailable.
- Decisions: opt-in CreationSurface Team variant, explicit All modules/Dashboard only preset controls, stored versus effective admin access in table and review; retain native discard confirmation and existing last-action removal behavior. No changes to auth, backend or shared default picker visuals.
- Skills: interface-design, better-motion, better-accessibility, react-best-practices, prior security review and table-fixes guidance.
- Acceptance evidence: Pending
- Independent review: Pending
- PR/integration evidence: Pending

## Handoff
- Next authorized action: Maintainer authorized CRM-071 after successful corrective CI; independent and visual review pending.
- Updated: 2026-12-03
