# CRM-024 — Account relationship context

- Status: BLOCKED
- Feature/spec: [Accounts listing](../accounts-list-redesign.md)
- Blocked by: CRM-022
- Owner/session: Unassigned
- Branch/base revision: feat/accounts-redesign / f59a9ff5c10d73a7d230f1d9863e48e76d613a59
- Risk: high

## Objective
Account relationship context for BDEs and organization administrators.

## Required reading
- [AGENTS.md](../../AGENTS.md)
- [ENGINEERING.md](../../ENGINEERING.md)
- [STATE.md](../../STATE.md)
- [Accounts specification](../accounts-list-redesign.md)
- [Contacts reference](../contacts-list-redesign.md)

## Scope
Add owner display and permission-scoped counts of live related contacts/open opportunities only after confirming authoritative predicates. No row-by-row requests.

## Out of scope
Global shell, account detail redesign, form redesign (CRM-010–021), role-policy changes, new dependencies, schema migrations and production deployment.

## Acceptance criteria
- [ ] Owner name verified.
- [ ] restricted modules omit counts.
- [ ] deleted and foreign-tenant rows excluded.
- [ ] no fake zero for unavailable data.
- [ ] Applicable regression and visual checks recorded.

## Verification plan
Node 22; frontend npm ci, scoped ESLint, npm run build, focused account tests and isolated Playwright coverage at 360/768/1440px; existing Contacts regressions for shared changes. Backend npm test and isolated permission/tenant checks for API changes. Synthetic data only.

## Evidence and review
- Baseline: f59a9ff5c10d73a7d230f1d9863e48e76d613a59
- Checks: NOT RUN
- Acceptance evidence: Pending
- Independent review: Pending
- PR/integration: Pending

## Handoff
- Remaining work/blockers: Await dependency acceptance.
- Next authorized action: Verify dependencies before claiming.
- Updated: 2026-11-30
