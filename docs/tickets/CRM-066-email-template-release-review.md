# CRM-066 — Integrated QA and release review

- Status: BLOCKED
- Feature/spec: [Email template redesign](../email-templates-redesign.md)
- Blocked by: CRM-059–065
- Owner/session: Unassigned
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
- Checks: NOT RUN
- Acceptance evidence: Pending
- Independent review: Pending
- Integration: Pending

## Handoff
- Next authorized action: Await prerequisites and maintainer progression.
- Updated: 2026-12-03
