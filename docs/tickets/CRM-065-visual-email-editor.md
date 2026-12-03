# CRM-065 — Controlled visual editor and safe upgrades

- Status: BLOCKED
- Feature/spec: [Email template redesign](../email-templates-redesign.md)
- Blocked by: CRM-061, CRM-062, CRM-064
- Owner/session: Unassigned
- Branch/base revision: feat/email-templates-redesign / cdbaca158ff28deaaf966a86395e29d501f4a55d
- Risk: High

## Objective
Controlled visual editor and safe upgrades as an independently verifiable outcome.

## Required reading
- [AGENTS.md](../../AGENTS.md)
- [ENGINEERING.md](../../ENGINEERING.md)
- [STATE.md](../../STATE.md)
- [PRODUCT.md](../../PRODUCT.md), [DESIGN.md](../../DESIGN.md), [CRM design](../../frontend/DESIGN.md)
- [Feature specification](../email-templates-redesign.md), relevant source and existing tests; select relevant vendored skills per AGENTS.

## Scope
Controlled headings, paragraphs, images, CTA, divider, signature, header/footer; HTML fallback, explicit before/after upgrade and recoverable original.

## Out of scope
No lossless arbitrary HTML conversion promise or automatic tenant rewrites.

## Acceptance criteria
- [ ] Block/source fidelity for supported formats, preserve unsupported custom HTML, permission and concurrency safeguards, rollback/export, default and reference integrity.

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
