# CRM-066 — Integrated QA and release review

- Status: IN_REVIEW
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
- Checks: CI 47132536900 SUCCESS at 0fc11ec (468 tests); screenshot artifact missing due to shared Playwright output cleanup. Integrated CI pending after upload ordering correction and upstream merge. Local runtime NOT RUN.
- Acceptance evidence: [Integrated release audit](../email-template-release-audit.md) maps requirements, review findings, remediation, compatibility limits, upstream overlap and rollback constraints. Added campaign consumer and empty visual validation regressions and success/failure screenshot artifacts. Fresh CI, actual visual inspection and independent reviewer approval pending.
- Independent review: Pending
- Integration: Authorized main-to-feature merge of 89aea604ab2572c6e6ab891d74082fa4684a0dc9; three overlapping paths resolved, 28 main-only paths imported exactly. Integrated CI pending.

## Handoff
- Next authorized action: Verify integrated CI and inspect visual evidence; maintainer local testing and separate review pending. No PR, merge into main or deployment authorized.
- Updated: 2026-12-03
