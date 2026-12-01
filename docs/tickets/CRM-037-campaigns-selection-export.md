# CRM-037 — Selection and safe exports

- Status: IN_REVIEW
- Feature/spec: [Campaigns redesign](../campaigns-list-redesign.md)
- Blocked by: None — CRM-036 [CI 46579602648](https://github.com/ThunderKhan/crm-vsph/actions/runs/46579602648) SUCCESS on exact branch head 7087c31; user authorized CRM-037.
- Owner/session: Campaign selection and export implementation
- Branch/base revision: feat/campaigns-redesign / dfa9e1fd10198f8c66944957721c22fb028d61aa
- Risk: high

## Objective
Selection and safe exports for authorized CRM users.

## Required reading
- [AGENTS.md](../../AGENTS.md)
- [ENGINEERING.md](../../ENGINEERING.md)
- [STATE.md](../../STATE.md)
- [Campaigns specification](../campaigns-list-redesign.md)
- [Projects reference](../projects-list-redesign.md)
- [CRM-015](CRM-015-campaign-create-edit.md)

## Scope
VIEW selection, page/selected CSV and branded XLSX, exact deletion confirmations and retry.

## Out of scope
Global shell, creation form redesign, delivery engine changes, schema migrations, new dependencies, unapproved permission-policy changes, production deployment and unrelated refactors.

## Acceptance criteria
- [ ] Page-local selection.
- [ ] independent DELETE.
- [ ] spreadsheet safety.
- [ ] confirmed outcomes.
- [ ] failed selection retained.

## Verification plan
Node 22; npm ci, frontend build, scoped lint and full lint regression, focused Node and Playwright tests, responsive/keyboard/reduced motion checks, existing module regressions, backend npm test and isolated MySQL where applicable. No production data or email delivery.

## Evidence and review
- Baseline: dfa9e1fd10198f8c66944957721c22fb028d61aa
- Checks: Source implementation and regression tests authored; fresh branch CI pending; no local runtime verification.
- Acceptance evidence: Pending runtime verification. VIEW selection; DELETE independently gated; page or selected CSV/XLSX; authorized relationship columns only; per-ID exact receipt and visible failed-selection retry.
- PR/integration: Pending.

## Handoff
- Next authorized action: Verify CI and local preview, then request authorization for CRM-038.
- Updated: 2026-12-01

## Verified progression
CRM-037 [CI 46581576961](https://github.com/ThunderKhan/crm-vsph/actions/runs/46581576961) SUCCESS on exact branch head f0df6c2; user authorized CRM-038.
