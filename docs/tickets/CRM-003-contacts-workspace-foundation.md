# CRM-003 — Contacts workspace foundation

- Status: IN_PROGRESS
- Feature/spec: [Contacts listing](../contacts-list-redesign.md)
- Blocked by: None
- Owner/session: Contacts redesign implementation session
- Branch/base revision: feat/contacts-redesign / ee9acfaa78c38a218c47c9b30b69916b7d8140d4
- Risk: standard

## Objective
Contacts workspace foundation for BDEs managing customer outreach.

## Required reading
- [AGENTS.md](../../AGENTS.md)
- [ENGINEERING.md](../../ENGINEERING.md)
- [STATE.md](../../STATE.md)
- [Contacts listing specification](../contacts-list-redesign.md)
- [Contact acceptance](../../log/contact-workspace-bde-acceptance.md)

## Scope
Replace listing layout only, retain API and contact deep links, permission-aware creation/edit/delete, page-level search and pagination, responsive rows and motion. Fetch full contact before editing to retain addresses.

## Out of scope
Global shell, contact details redesign, role-policy changes, new dependencies and production deployment.

## Acceptance criteria
- [ ] No clipped actions or overlapping columns at desktop; narrow layout keeps data accessible.
- [ ] Existing contact details navigation, account links and CRUD preserved.
- [ ] Search resets pagination; stale responses cannot overwrite current results.
- [ ] Loading, empty, error and retry are distinct; keyboard and reduced-motion checks pass.

## Verification plan
Run frontend npm run lint:contact, npm run build, npm run test:contact-workspace, npm run test:contact-preview, npm run test:contact-motion and npm run test:contact-browser. Run relevant new tests and backend tests for API changes. Inspect isolated synthetic records at 360/768/1440px, keyboard navigation, reduced motion and denied actions.

## Evidence and review
- Baseline: ee9acfaa78c38a218c47c9b30b69916b7d8140d4
- Checks: NOT RUN — remote connector only; local git cannot resolve github.com in this environment.
- Acceptance evidence: Initial source implementation staged; runtime validation pending.
- Independent review: Pending
- PR/integration: Pending

## Handoff
- Remaining work/blockers: Run new listing unit tests, lint/build/browser suite and manual QA; reconcile findings before review.
- Next authorized action: Verify foundation and resolve regressions.
- Updated: 2026-11-30
