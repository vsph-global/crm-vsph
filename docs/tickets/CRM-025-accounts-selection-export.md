# CRM-025 — Account selection, export and bulk operations

- Status: BLOCKED
- Feature/spec: [Accounts listing](../accounts-list-redesign.md)
- Blocked by: CRM-022, CRM-023
- Owner/session: Unassigned
- Branch/base revision: feat/accounts-redesign / f59a9ff5c10d73a7d230f1d9863e48e76d613a59
- Risk: high

## Objective
Account selection, export and bulk operations for BDEs and organization administrators.

## Required reading
- [AGENTS.md](../../AGENTS.md)
- [ENGINEERING.md](../../ENGINEERING.md)
- [STATE.md](../../STATE.md)
- [Accounts specification](../accounts-list-redesign.md)
- [Contacts reference](../contacts-list-redesign.md)

## Scope
Page-local selection, accessible animated controls, CSV and branded XLSX with explicit scope and spreadsheet safety; accurate deletion results and partial failure recovery. Reuse stable Contacts primitives only with regression coverage.

## Out of scope
Global shell, account detail redesign, form redesign (CRM-010–021), role-policy changes, new dependencies, schema migrations and production deployment.

## Acceptance criteria
- [ ] Selection resets with dataset changes.
- [ ] VIEW permits export.
- [ ] DELETE gate enforced.
- [ ] selected/current-page files validated.
- [ ] actual deletion counts and failure handling correct.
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
