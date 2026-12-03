# CRM-063 — Template organization and reuse

- Status: IN_REVIEW
- Feature/spec: [Email template redesign](../email-templates-redesign.md)
- Blocked by: CRM-062 — green CI 47087139482 at 815ec80; maintainer authorized progression.
- Owner/session: Email template implementation session
- Branch/base revision: feat/email-templates-redesign / cdbaca158ff28deaaf966a86395e29d501f4a55d
- Risk: Standard

## Objective
Template organization and reuse as an independently verifiable outcome.

## Required reading
- [AGENTS.md](../../AGENTS.md)
- [ENGINEERING.md](../../ENGINEERING.md)
- [STATE.md](../../STATE.md)
- [PRODUCT.md](../../PRODUCT.md), [DESIGN.md](../../DESIGN.md), [CRM design](../../frontend/DESIGN.md)
- [Feature specification](../email-templates-redesign.md), relevant source and existing tests; select relevant vendored skills per AGENTS.

## Scope
Persistent predefined categories, filters, duplication (new non-default ID), HTML import/export and contextual management.

## Out of scope
No analytics or folder system.

## Acceptance criteria
- [ ] Category migration compatibility, tenant-scoped CRUD, duplicate preserves HTML and text, import/export fidelity and errors.

## Verification plan
Node 22; frontend focused node tests, scoped lint, build, Playwright isolated fixture and existing relevant regressions. Backend full tests and isolated populated/empty DB migration tests where affected. Keyboard, reduced motion and visual checks. Record actual results; rollback by scoped revert, preserve additive schema where needed until separately reviewed.

## Evidence and review
- Baseline: cdbaca158ff28deaaf966a86395e29d501f4a55d
- Checks: CI [47088963463](https://github.com/ThunderKhan/crm-vsph/actions/runs/47088963463) SUCCESS at ac006ac; both jobs and required steps passed. Local runtime NOT RUN.
- Acceptance evidence: Additive category enum, existing records UNCATEGORIZED, eight predefined categories, studio assignment and combined library filters, server-side tenant/category validation, permission-aware contextual reuse actions. Duplicate uses the stored source in a tenant-locked transaction, new ID, original subject/HTML/text/category, always non-default DRAFT; client overrides ignored. UTF-8 .html/.htm import limited to 65,535 bytes (MySQL TEXT), confirmation before replacing source, no execution; raw HTML download only, not metadata or plain text. Populated migration, authenticated HTTP/DB, frontend unit/browser regressions authored; CI passed at ac006ac; independent/visual review pending.
- Independent review: Pending
- Integration: Pending

## Handoff
- Next authorized action: Maintainer authorized CRM-064 after green CI; retain IN_REVIEW until independent/visual review and integration.
- Updated: 2026-12-03
