# CRM-035 — Campaign discovery

- Status: BLOCKED
- Feature/spec: [Campaigns redesign](../campaigns-list-redesign.md)
- Blocked by: CRM-034 shared browser regression remediation; fresh CI required
- Owner/session: Unassigned
- Branch/base revision: feat/campaigns-redesign / dfa9e1fd10198f8c66944957721c22fb028d61aa
- Risk: high

## Objective
Campaign discovery for authorized CRM users.

## Required reading
- [AGENTS.md](../../AGENTS.md)
- [ENGINEERING.md](../../ENGINEERING.md)
- [STATE.md](../../STATE.md)
- [Campaigns specification](../campaigns-list-redesign.md)
- [Projects reference](../projects-list-redesign.md)
- [CRM-015](CRM-015-campaign-create-edit.md)

## Scope
All/My views, server-side owner/date filters and search, bounded pagination and deterministic sorting.

## Out of scope
Global shell, creation form redesign, delivery engine changes, schema migrations, new dependencies, unapproved permission-policy changes, production deployment and unrelated refactors.

## Acceptance criteria
- [ ] Combined dataset filters.
- [ ] validated inputs.
- [ ] same-tenant results.
- [ ] existing list callers.
- [ ] request freshness.

## Verification plan
Node 22; npm ci, frontend build, scoped lint and full lint regression, focused Node and Playwright tests, responsive/keyboard/reduced motion checks, existing module regressions, backend npm test and isolated MySQL where applicable. No production data or email delivery.

## Evidence and review
- Baseline: dfa9e1fd10198f8c66944957721c22fb028d61aa
- Checks: NOT RUN
- Acceptance evidence: Pending.
- PR/integration: Pending.

## Handoff
- Next authorized action: User approved CRM-035; start only after CRM-034 remediation verification. No additional scope approval required.
- Updated: 2026-12-01
