# CRM-024 — Account relationship context

- Status: IN_REVIEW
- Feature/spec: [Accounts listing](../accounts-list-redesign.md)
- Blocked by: None — CRM-022 CI passed; user authorized progression
- Owner/session: Accounts redesign session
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

## Implemented semantics
- Opt-in context=1; legacy list clients retain the existing response shape. Owner name lookup scoped to the authenticated tenant.
- Linked contacts: direct account FK, same tenant, contact_deleted_at null (all live records irrespective of contact status). Open opportunities: PITCH_DONE, FOLLOW_UP, CONTRACT_OUT, same tenant, direct account FK. Null and terminal stages excluded; opportunities are hard-deleted. No task/dashboard personal scope applied to list metrics.
- Server VIEW permission independently gates each metric; restricted and unavailable omit numeric counts. Platform-wide sessions receive unavailable enrichment. At most three page-bounded queries; an aggregate failure does not manufacture zero.
- Owner plus compact relationships column; hide denied metrics. DEV fixture simulates zero, restricted and unavailable states.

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
- Checks: authored aggregate, fixture, browser and isolated database HTTP tests; combined CI run 46398703555 SUCCESS at 00bf6de; integration detail hardening requires fresh CI. Source changes only; no local runtime claim.
- Acceptance evidence: implementation committed; combined automated verification passed; integration review and visual acceptance remain pending.
- Independent review: Pending
- PR/integration: Pending

## Handoff
- Remaining work/blockers: Verify fresh CI, including prior discovery regression. Local full checkout previously blocked by DNS.
- Next authorized action: Inspect CI and resolve any issues before release.
- Updated: 2026-11-30
