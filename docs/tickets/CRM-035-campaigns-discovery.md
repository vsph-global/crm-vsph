# CRM-035 — Campaign discovery

- Status: IN_REVIEW
- Feature/spec: [Campaigns redesign](../campaigns-list-redesign.md)
- Blocked by: None — CRM-034 remediation [CI 46575340878](https://github.com/ThunderKhan/crm-vsph/actions/runs/46575340878) completed SUCCESS on exact branch head 2dc40e5. User accepted preview and authorized CRM-035. Independent final review remains pending.
- Owner/session: Campaign discovery implementation session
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
- Checks: Node 22.16.0 focused tests on Git-hash-verified copies from 1356295: backend campaign-list-query.test.js 5/5 PASS; frontend campaign-list.test.mjs 6/6 PASS, zero failures/skips. Full checkout unavailable locally (GitHub DNS resolution failed). [Combined CI run 46577504478](https://github.com/ThunderKhan/crm-vsph/actions/runs/46577504478) status pending at handoff. Integrated browser, build, lint and database acceptance depend on this CI; no independent review or maintainer preview yet.
- Acceptance evidence: Pending execution and independent review. Legacy name-only search and limit=100 retained; discovery=1 enables tenant-scoped owner search and suppresses legacy unscoped relationship counts.
- PR/integration: Pending.

## Handoff
- Next authorized action: Verify combined CI and local preview; CRM-036 needs progression authorization.
- Updated: 2026-12-01

## Verified progression
CRM-035 [CI 46577504478](https://github.com/ThunderKhan/crm-vsph/actions/runs/46577504478) SUCCESS on 1356295; subsequent 1f17605 documentation-only; user authorized CRM-036.
