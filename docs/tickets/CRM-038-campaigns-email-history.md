# CRM-038 — Email history workspace

- Status: BLOCKED
- Feature/spec: [Campaigns redesign](../campaigns-list-redesign.md)
- Blocked by: CRM-034 — scheduled after CRM-037 on the shared branch
- Owner/session: Unassigned
- Branch/base revision: feat/campaigns-redesign / dfa9e1fd10198f8c66944957721c22fb028d61aa
- Risk: high

## Objective
Email history workspace for authorized CRM users.

## Required reading
- [AGENTS.md](../../AGENTS.md)
- [ENGINEERING.md](../../ENGINEERING.md)
- [STATE.md](../../STATE.md)
- [Campaigns specification](../campaigns-list-redesign.md)
- [Projects reference](../projects-list-redesign.md)
- [CRM-015](CRM-015-campaign-create-edit.md)

## Scope
Responsive history, server-side discovery, details, actual sending counts and tab-specific export.

## Out of scope
Global shell, creation form redesign, delivery engine changes, schema migrations, new dependencies, unapproved permission-policy changes, production deployment and unrelated refactors.

## Acceptance criteria
- [ ] Search/filter/page.
- [ ] accessible details.
- [ ] refresh.
- [ ] preserve composer/attachments.
- [ ] mocked delivery only.

## Verification plan
Node 22; npm ci, frontend build, scoped lint and full lint regression, focused Node and Playwright tests, responsive/keyboard/reduced motion checks, existing module regressions, backend npm test and isolated MySQL where applicable. No production data or email delivery.

## Evidence and review
- Baseline: dfa9e1fd10198f8c66944957721c22fb028d61aa
- Checks: NOT RUN
- Acceptance evidence: Pending.
- PR/integration: Pending.

## Handoff
- Next authorized action: Wait for dependency verification and progression authorization.
- Updated: 2026-12-01
