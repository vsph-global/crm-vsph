# CRM-034 — Campaigns workspace foundation

- Status: IN_REVIEW
- Feature/spec: [Campaigns redesign](../campaigns-list-redesign.md)
- Blocked by: None
- Owner/session: Campaigns redesign implementation session
- Branch/base revision: feat/campaigns-redesign / dfa9e1fd10198f8c66944957721c22fb028d61aa
- Risk: standard

## Objective
Campaigns workspace foundation for authorized CRM users.

## Required reading
- [AGENTS.md](../../AGENTS.md)
- [ENGINEERING.md](../../ENGINEERING.md)
- [STATE.md](../../STATE.md)
- [Campaigns specification](../campaigns-list-redesign.md)
- [Projects reference](../projects-list-redesign.md)
- [CRM-015](CRM-015-campaign-create-edit.md)

## Scope
Flat native-shell listing with existing API, search, paging, safe current-page CSV, accessible actions, existing form/detail/composer/history entry points, synthetic preview, retry and responsive motion.

## Out of scope
Global shell, creation form redesign, delivery engine changes, schema migrations, new dependencies, unapproved permission-policy changes, production deployment and unrelated refactors.

## Acceptance criteria
- [ ] Search resets page and selection.
- [ ] stale responses ignored.
- [ ] restricted CREATE/EDIT/DELETE hidden.
- [ ] preview fails closed.
- [ ] existing entry points and viewport/keyboard checks.
- [ ] unscoped relationship counts withheld.

## Verification plan
Node 22; npm ci, frontend build, scoped lint and full lint regression, focused Node and Playwright tests, responsive/keyboard/reduced motion checks, existing module regressions, backend npm test and isolated MySQL where applicable. No production data or email delivery.

## Evidence and review
- Baseline: dfa9e1fd10198f8c66944957721c22fb028d61aa
- Checks: Source implementation and tests authored; integrated build/lint/browser/backend NOT RUN locally (GitHub DNS unavailable). Branch CI required. Independent review and maintainer visual/real smoke pending.
- Acceptance evidence: Pending.
- PR/integration: Pending.

## Handoff
- Next authorized action: Verify exact branch CI and review native preview; do not progress without authorization.
- Updated: 2026-12-01
