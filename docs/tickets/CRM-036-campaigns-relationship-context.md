# CRM-036 — Secure relationship context

- Status: IN_REVIEW
- Feature/spec: [Campaigns redesign](../campaigns-list-redesign.md)
- Blocked by: None — CRM-035 [CI 46577504478](https://github.com/ThunderKhan/crm-vsph/actions/runs/46577504478) SUCCESS on 1356295; subsequent 1f17605 documentation-only; user authorized CRM-036.
- Owner/session: Campaign relationship implementation
- Branch/base revision: feat/campaigns-redesign / dfa9e1fd10198f8c66944957721c22fb028d61aa
- Risk: high

## Objective
Secure relationship context for authorized CRM users.

## Required reading
- [AGENTS.md](../../AGENTS.md)
- [ENGINEERING.md](../../ENGINEERING.md)
- [STATE.md](../../STATE.md)
- [Campaigns specification](../campaigns-list-redesign.md)
- [Projects reference](../projects-list-redesign.md)
- [CRM-015](CRM-015-campaign-create-edit.md)

## Scope
Permission-aware live contacts/open opportunities and related detail/update hardening.

## Out of scope
Global shell, creation form redesign, delivery engine changes, schema migrations, new dependencies, unapproved permission-policy changes, production deployment and unrelated refactors.

## Acceptance criteria
- [ ] Independent related VIEW.
- [ ] no false zero.
- [ ] foreign/deleted records excluded.
- [ ] direct ID denied.
- [ ] negative tests.

## Verification plan
Node 22; npm ci, frontend build, scoped lint and full lint regression, focused Node and Playwright tests, responsive/keyboard/reduced motion checks, existing module regressions, backend npm test and isolated MySQL where applicable. No production data or email delivery.

## Evidence and review
- Baseline: dfa9e1fd10198f8c66944957721c22fb028d61aa
- Checks: Implementation and tests authored; fresh integrated CI pending.
- Acceptance evidence: Pending runtime verification. List aggregates only authorized related modules across live same-tenant page; detail collections independently gated; deleted read/update excluded; legacy counts safe, all-opportunity semantics retained.
- PR/integration: Pending.

## Handoff
- Next authorized action: Verify combined CI, local preview and independent review; CRM-037 requires authorization.
- Updated: 2026-12-01

## Verified progression
CRM-036 [CI 46579602648](https://github.com/ThunderKhan/crm-vsph/actions/runs/46579602648) SUCCESS on exact branch head 7087c31; user authorized CRM-037.
