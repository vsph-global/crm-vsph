# CRM-064 — Professional HTML email redesign

- Status: BLOCKED
- Feature/spec: [Email template redesign](../email-templates-redesign.md)
- Blocked by: CRM-060
- Owner/session: Unassigned
- Branch/base revision: feat/email-templates-redesign / cdbaca158ff28deaaf966a86395e29d501f4a55d
- Risk: High

## Objective
Professional HTML email redesign as an independently verifiable outcome.

## Required reading
- [AGENTS.md](../../AGENTS.md)
- [ENGINEERING.md](../../ENGINEERING.md)
- [STATE.md](../../STATE.md)
- [PRODUCT.md](../../PRODUCT.md), [DESIGN.md](../../DESIGN.md), [CRM design](../../frontend/DESIGN.md)
- [Feature specification](../email-templates-redesign.md), relevant source and existing tests; select relevant vendored skills per AGENTS.

## Scope
Redesign all 15 built-ins plus proposed employee/organization starter examples; fluid outer width, readable content, meaningful CTA with valid destinations only, HTML and plain-text parity; secure reset only if real workflow exists.

## Out of scope
No production reseed, live send or unsupported CTA variables.

## Acceptance criteria
- [ ] Preview all variants.
- [ ] responsive table/inline styling, real HTTPS destinations or non-button alternative, no fabricated reset flow.
- [ ] test contact and campaign rendering.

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
