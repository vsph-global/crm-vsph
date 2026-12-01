# CRM-038 — Email history workspace

- Status: IN_REVIEW
- Feature/spec: [Campaigns redesign](../campaigns-list-redesign.md)
- Blocked by: None — CRM-037 [CI 46581576961](https://github.com/ThunderKhan/crm-vsph/actions/runs/46581576961) SUCCESS on exact branch head f0df6c2; user authorized CRM-038.
- Owner/session: Email history implementation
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
- Checks: Source implementation and regression tests authored; integrated CI and independent review pending; no local runtime verification.
- Acceptance evidence: Pending runtime verification. Bounded history filters, metadata-only list, actual stored counts, native keyboard dialog, current-page CSV/XLSX, composer refresh and opt-in synthetic attachment send tests.
- PR/integration: Pending.

## Handoff
- Next authorized action: Verify combined CI and perform independent review and isolated local visual/smoke acceptance before proposing a PR.
- Updated: 2026-12-01
