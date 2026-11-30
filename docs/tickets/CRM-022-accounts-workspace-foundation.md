# CRM-022 — Accounts workspace foundation

- Status: IN_REVIEW
- Feature/spec: [Accounts listing](../accounts-list-redesign.md)
- Blocked by: None
- Owner/session: Accounts redesign session
- Branch/base revision: feat/accounts-redesign / f59a9ff5c10d73a7d230f1d9863e48e76d613a59
- Risk: standard

## Objective
Accounts workspace foundation for BDEs and organization administrators.

## Required reading
- [AGENTS.md](../../AGENTS.md)
- [ENGINEERING.md](../../ENGINEERING.md)
- [STATE.md](../../STATE.md)
- [Accounts specification](../accounts-list-redesign.md)
- [Contacts reference](../contacts-list-redesign.md)

## Scope
Flat native-shell list with existing data; compact identity/code, type, industry, location, status, search, pagination, permission-aware actions, existing detail and form entry, error/retry and loading states. Development-only isolated preview with synthetic records.

## Out of scope
Global shell, account detail redesign, form redesign (CRM-010–021), role-policy changes, new dependencies, schema migrations and production deployment.

## Acceptance criteria
- [ ] Search resets pagination.
- [ ] obsolete responses cannot replace current results.
- [ ] keyboard access and mobile layout work.
- [ ] existing create/edit/detail/delete/export entrypoints preserved.
- [x] Fixture adapter rejects unsupported calls (isolated test).
- [ ] Applicable regression and visual checks recorded.

## Verification plan
Node 22; frontend npm ci, scoped ESLint, npm run build, focused account tests and isolated Playwright coverage at 360/768/1440px; existing Contacts regressions for shared changes. Backend npm test and isolated permission/tenant checks for API changes. Synthetic data only.

## Evidence and review
- Baseline: f59a9ff5c10d73a7d230f1d9863e48e76d613a59
- Checks: Node v22.16.0: node --test tests/account-list.test.mjs tests/accounts-preview.test.mjs: 5/5 PASS, 0 failures. All four test/fixture source blob hashes match branch 97ccb8d. Earlier red/green execution was not independently evidenced; no claim of observed red. Full React build, browser and lint NOT RUN locally; git ls-remote failed DNS resolution. Branch-specific CI run [46395713510](https://github.com/ThunderKhan/crm-vsph/actions/runs/46395713510) at 9adb30d SUCCESS: unit/fixture, build, strict lint, Accounts and Contacts browser checks all passed. User approved progression. Independent release review remains pending.
- Acceptance evidence: initial native-shell list source implemented; user requested progression 2026-11-30; full runtime acceptance evidence remains pending.
- Independent review: Pending
- PR/integration: Pending

## Handoff
- Remaining work/blockers: Initial DEV-only preview and mobile select-page markup committed; preview fixture checks, full app build/lint/browser and visual acceptance pending. Create/edit writes deliberately unsupported in the preview; existing form integration and permissions remain unverified. Local Git checkout blocked by DNS in agent runtime.
- Next authorized action: Dependency verification accepted for CRM-023; independent release review remains pending.
- Updated: 2026-11-30
