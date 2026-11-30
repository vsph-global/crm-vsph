# CRM-006 — Selection and export workflow

- Status: BLOCKED
- Feature/spec: [Contacts listing](../contacts-list-redesign.md)
- Blocked by: CRM-003
- Owner/session: Unassigned
- Branch/base revision: feat/contacts-redesign / ee9acfaa78c38a218c47c9b30b69916b7d8140d4
- Risk: standard

## Objective
Selection and export workflow for BDEs managing customer outreach.

## Required reading
- [AGENTS.md](../../AGENTS.md)
- [ENGINEERING.md](../../ENGINEERING.md)
- [STATE.md](../../STATE.md)
- [Contacts listing specification](../contacts-list-redesign.md)
- [Contact acceptance](../../log/contact-workspace-bde-acceptance.md)

## Scope
Refine selection scope, CSV export and safe bulk deletion; no new bulk reassignment or sending.

## Out of scope
Global shell, contact details redesign, role-policy changes, new dependencies and production deployment.

## Acceptance criteria
- [ ] Selection semantics are predictable across pages and filters.
- [ ] Export explicitly describes scope and handles unsafe spreadsheet values.
- [ ] Bulk delete confirms scope and handles partial failures.

## Verification plan
Run frontend npm run lint:contact, npm run build, npm run test:contact-workspace, npm run test:contact-preview, npm run test:contact-motion and npm run test:contact-browser. Run relevant new tests and backend tests for API changes. Inspect isolated synthetic records at 360/768/1440px, keyboard navigation, reduced motion and denied actions.

## Evidence and review
- Baseline: ee9acfaa78c38a218c47c9b30b69916b7d8140d4
- Checks: NOT RUN — remote connector only; local git cannot resolve github.com in this environment.
- Acceptance evidence: Pending
- Independent review: Pending
- PR/integration: Pending

## Handoff
- Remaining work/blockers: Dependency evidence and implementation pending.
- Next authorized action: Wait for dependency verification and review.
- Updated: 2026-11-30
