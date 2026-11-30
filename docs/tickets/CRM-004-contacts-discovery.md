# CRM-004 — Dataset-level contact views and filters

- Status: BLOCKED
- Feature/spec: [Contacts listing](../contacts-list-redesign.md)
- Blocked by: CRM-003
- Owner/session: Unassigned
- Branch/base revision: feat/contacts-redesign / ee9acfaa78c38a218c47c9b30b69916b7d8140d4
- Risk: standard

## Objective
Dataset-level contact views and filters for BDEs managing customer outreach.

## Required reading
- [AGENTS.md](../../AGENTS.md)
- [ENGINEERING.md](../../ENGINEERING.md)
- [STATE.md](../../STATE.md)
- [Contacts listing specification](../contacts-list-redesign.md)
- [Contact acceptance](../../log/contact-workspace-bde-acceptance.md)

## Scope
Add server-side views, composable filters and stable sorting using validated bounded parameters.

## Out of scope
Global shell, contact details redesign, role-policy changes, new dependencies and production deployment.

## Acceptance criteria
- [ ] Filter the complete authorized dataset, not only visible rows.
- [ ] Preserve tenant scope and permission checks; totals and pagination accurate.
- [ ] Negative cases and regression checks pass.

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
