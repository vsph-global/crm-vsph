# CRM-025 — Account selection, export and bulk operations

- Status: IN_REVIEW
- Feature/spec: [Accounts listing](../accounts-list-redesign.md)
- Blocked by: None — CRM-022/023 CI passed and user authorized progression
- Owner/session: Accounts redesign session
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

## Implemented contract
VIEW permits page-local selection and CSV/XLSX; DELETE separately gates destructive actions. Export selected rows in display order, otherwise current page; nine fixed columns (code, name, type, industry, city, country, owner, status, employees), no related counts. Shared workbook writer keeps Contacts compatibility and generates inline text with branded header, freeze pane, autofilter and safe CSV fields. Soft-delete updateMany excludes already deleted and foreign tenant rows, reports actual affected count and accepts bounded validated IDs. Listing issues sequential single-ID requests, confirms only deletedCount=1, reloads and keeps failed visible selections for retry; unknown network outcomes are not claimed as deleted. No detail form changes.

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
- Checks: new unit, OOXML CRC/structure, fixture, browser and isolated HTTP tests authored; combined CI run 46398703555 SUCCESS at 00bf6de; integration hardening requires fresh CI. Prior CRM-022/023 successful CI verified.
- Acceptance evidence: source committed; combined automated verification passed; independent review and visual acceptance remain pending.
- Independent review: Pending
- PR/integration: Pending

## Handoff
- Remaining work/blockers: Fresh combined CI, independent review and user visual acceptance pending. Local Git checkout previously blocked by DNS.
- Next authorized action: Inspect full CI and resolve findings before integration gate.
- Updated: 2026-11-30
