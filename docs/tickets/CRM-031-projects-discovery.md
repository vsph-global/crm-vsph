# CRM-031 — Project discovery

- Status: BLOCKED
- Feature/spec: [Projects listing](../projects-list-redesign.md)
- Blocked by: CRM-030 verified and progression authorized
- Owner/session: Unassigned
- Branch/base revision: feat/projects-redesign / 3cc49c0521ad023ab7527ff6b73ef17f01f50433
- Risk: high

## Objective
Project discovery for authorized CRM users.

## Required reading
- [AGENTS.md](../../AGENTS.md)
- [ENGINEERING.md](../../ENGINEERING.md)
- [STATE.md](../../STATE.md)
- [Projects specification](../projects-list-redesign.md)
- [Accounts reference](../accounts-list-redesign.md)
- [Contacts reference](../contacts-list-redesign.md)

## Scope
All/Active/Inactive views, type/status/location/date filters, stable sorting, bounded query inputs, existing client compatibility.

## Out of scope
Global shell, project form redesign (CRM-014), project detail visual redesign, unapproved role changes, schema migrations, new dependencies, production deployment.

## Acceptance criteria
- [ ] Server-side combined filters across dataset
- [ ] invalid query rejected
- [ ] null values honest
- [ ] deterministic ordering
- [ ] tenant isolation
- [ ] stale response handling.

## Verification plan
Node 22; frontend npm ci, npm run build, scoped lint and lint-regression comparison, focused Node tests and Playwright at 360/768/1440, reduced motion and restricted roles; existing Accounts/Contacts regressions. Backend npm test, isolated MySQL and negative authorization tests for affected API behavior. Synthetic data only.

## Evidence and review
- Baseline: 3cc49c0521ad023ab7527ff6b73ef17f01f50433
- Checks: NOT RUN
- Independent review: Pending
- PR/integration evidence: Pending

## Handoff
- Next authorized action: Verify dependencies before claiming.
- Updated: 2026-11-30
