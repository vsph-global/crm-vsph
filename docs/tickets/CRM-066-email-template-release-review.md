# CRM-066 — Integrated QA and release review

- Status: IN_PROGRESS
- Feature/spec: [Email template redesign](../email-templates-redesign.md)
- Blocked by: CRM-059–065 — prior CI gates passed, maintainer authorized review.
- Owner/session: Email template release review session
- Branch/base revision: feat/email-templates-redesign / cdbaca158ff28deaaf966a86395e29d501f4a55d
- Risk: High

## Objective
Integrated QA and release review as an independently verifiable outcome.

## Required reading
- [AGENTS.md](../../AGENTS.md)
- [ENGINEERING.md](../../ENGINEERING.md)
- [STATE.md](../../STATE.md)
- [PRODUCT.md](../../PRODUCT.md), [DESIGN.md](../../DESIGN.md), [CRM design](../../frontend/DESIGN.md)
- [Feature specification](../email-templates-redesign.md), relevant source and existing tests; select relevant vendored skills per AGENTS.

## Scope
Verify requirements, responsive/accessibility/motion, email renderer, security, migrations, existing consumers, production fixture exclusion, independent and maintainer review.

## Out of scope
No merge or deployment without authorization.

## Acceptance criteria
- [ ] Full CI at exact head, visual evidence, explicit client compatibility limitations, independent review, scoped diff and rollback.

## Verification plan
Node 22; frontend focused node tests, scoped lint, build, Playwright isolated fixture and existing relevant regressions. Backend full tests and isolated populated/empty DB migration tests where affected. Keyboard, reduced motion and visual checks. Record actual results; rollback by scoped revert, preserve additive schema where needed until separately reviewed.

## Evidence and review
- Baseline: cdbaca158ff28deaaf966a86395e29d501f4a55d
- Checks: Prior head 0bd322e CI 47129087861 SUCCESS; new exact-head CI pending. Local runtime NOT RUN.
- Acceptance evidence: [Integrated release audit](../email-template-release-audit.md) maps requirements, review findings, remediation, compatibility limits, upstream overlap and rollback constraints. Added campaign consumer and empty visual validation regressions and success/failure screenshot artifacts. Fresh CI, actual visual inspection and independent reviewer approval pending.
- Independent review: Pending
- Integration: Pending

## Handoff
- Next authorized action: Verify fresh CI and inspect visual evidence, reconcile current upstream main with maintainer authorization, obtain independent and maintainer approval. No PR, merge or deployment authorized.
- Updated: 2026-12-03
