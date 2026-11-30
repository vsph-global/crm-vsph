# CRM-005 — Outreach context and follow-up views

- Status: BLOCKED
- Feature/spec: [Contacts listing](../contacts-list-redesign.md)
- Blocked by: CRM-004 and task-scope review
- Owner/session: Unassigned
- Branch/base revision: feat/contacts-redesign / ee9acfaa78c38a218c47c9b30b69916b7d8140d4
- Risk: high

## Objective
Outreach context and follow-up views for BDEs managing customer outreach.

## Required reading
- [AGENTS.md](../../AGENTS.md)
- [ENGINEERING.md](../../ENGINEERING.md)
- [STATE.md](../../STATE.md)
- [Contacts listing specification](../contacts-list-redesign.md)
- [Contact acceptance](../../log/contact-workspace-bde-acceptance.md)

## Scope
Add bounded permission-aware last interaction and next follow-up summaries using existing records; avoid per-row fetches.

## Out of scope
Global shell, contact details redesign, role-policy changes, new dependencies and production deployment.

## Acceptance criteria
- [ ] No restricted task or activity disclosure.
- [ ] Unknown or inaccessible information is not shown as no activity.
- [ ] Due-contact view uses correct task and time semantics.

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
