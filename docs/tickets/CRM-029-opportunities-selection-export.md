# CRM-029 — Opportunity selection, export and bulk operations

- Status: IN_REVIEW
- Feature/spec: [Opportunities listing](../opportunities-list-redesign.md)
- Blocked by: None — preceding three CI gates passed; progression authorized
- Owner/session: Opportunities redesign session
- Branch/base revision: feat/opportunities-redesign / 3cc49c0521ad023ab7527ff6b73ef17f01f50433
- Risk: high

## Objective
Opportunity selection, export and bulk operations for BDEs and organization administrators.

## Required reading
- [AGENTS.md](../../AGENTS.md)
- [ENGINEERING.md](../../ENGINEERING.md)
- [STATE.md](../../STATE.md)
- [Specification](../opportunities-list-redesign.md)
- [Accounts reference](../accounts-list-redesign.md)

## Scope
VIEW selection and page/selected CSV and branded XLSX; DELETE separately gates hard deletion; accurate confirmation and recovery.

## Implementation contract
- Selection requires VIEW, is page-local, resets on query/page changes, and uses existing indeterminate checkbox and row feedback.
- Export selected rows when selection exists, otherwise current page; 20-row bound, explicit filenames, genuine branded Opportunities workbook (8 columns), no formulas or external relationships. CSV formula mitigation, XLSX literal text; exact formatted currency/amount kept together. Related columns blank without independent VIEW permission; no identifiers exported.
- DELETE separately gates actions and API. Explicit irreversible confirmation, sequential scoped single-record requests, success only with exactly one confirmed deletion. Refresh after every attempt; retry selection limited to failed records still visible. A lost response is not claimed as success or automatically replayed.
- Existing hard-delete semantics retained; schema review found outgoing opportunity foreign keys, no modeled dependent opportunity relation. Integration tests verify related account/contact survive and foreign tenant rows are untouched.
- Shared export component gains an additive Opportunities format; Contacts/Accounts outputs unchanged.

## Out of scope
Global shell, form redesign (CRM-013), role policy changes, schema migrations, new dependencies and deployment.

## Acceptance criteria
- [ ] Page-local selection
- [ ] spreadsheet-safe exports
- [ ] partial and unknown failure handling
- [ ] denied delete
- [ ] actual deletion confirmed.

## Verification plan
Node 22; focused Node tests, scoped ESLint, frontend build, Chromium at 360/768/1440, Contacts/Accounts regressions, isolated backend tests, independent review, maintainer visual acceptance.

## Evidence and review
- Baseline: 3cc49c0521ad023ab7527ff6b73ef17f01f50433
- Checks: NOT RUN locally; scoped frontend, workbook, browser and isolated database regression tests authored; CI [46426863574](https://github.com/ThunderKhan/crm-vsph/actions/runs/46426863574) SUCCESS at 1a41046; user authorized final audit. Additional detail deletion and activity access regressions authored, fresh CI pending.
- Acceptance and independent review: Pending.
- PR/integration: Pending.

## Handoff
- Next authorized action: Verify audit commit CI; independent review and maintainer visual acceptance before PR.
- Updated: 2026-11-30
