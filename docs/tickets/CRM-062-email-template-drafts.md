# CRM-062 — Draft lifecycle and delivery protection

- Status: BLOCKED
- Feature/spec: [Email template redesign](../email-templates-redesign.md)
- Blocked by: CRM-061
- Owner/session: Unassigned
- Branch/base revision: feat/email-templates-redesign / cdbaca158ff28deaaf966a86395e29d501f4a55d
- Risk: High

## Objective
Draft lifecycle and delivery protection as an independently verifiable outcome.

## Required reading
- [AGENTS.md](../../AGENTS.md)
- [ENGINEERING.md](../../ENGINEERING.md)
- [STATE.md](../../STATE.md)
- [PRODUCT.md](../../PRODUCT.md), [DESIGN.md](../../DESIGN.md), [CRM design](../../frontend/DESIGN.md)
- [Feature specification](../email-templates-redesign.md), relevant source and existing tests; select relevant vendored skills per AGENTS.

## Scope
Additive draft status, legacy records ready by default, saved blank/scaffold drafts, transition validation, prevent default/send selection and server-side delivery for incomplete drafts.

## Out of scope
No changes to onboarding/auth or existing historical email snapshots.

## Acceptance criteria
- [ ] Migration on populated isolated DB, both delivery paths deny drafts, cross-tenant/role denial, defaults atomic, legacy API compatible.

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
