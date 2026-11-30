# CRM-029 — Opportunity selection, export and bulk operations

- Status: BLOCKED
- Feature/spec: [Opportunities listing](../opportunities-list-redesign.md)
- Blocked by: CRM-026, CRM-027, CRM-028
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
- Checks: NOT RUN — local Git DNS failure; remote source and regression tests authored.
- Acceptance and independent review: Pending.
- PR/integration: Pending.

## Handoff
- Next authorized action: Verify blocking ticket evidence before implementation.
- Updated: 2026-11-30
