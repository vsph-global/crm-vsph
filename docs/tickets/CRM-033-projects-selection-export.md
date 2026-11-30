# CRM-033 — Selection and safe exports

- Status: IN_REVIEW
- Feature/spec: [Projects listing](../projects-list-redesign.md)
- Blocked by: None — CRM-030/031/032 CI passed; progression authorized
- Owner/session: Projects redesign session
- Branch/base revision: feat/projects-redesign / 3cc49c0521ad023ab7527ff6b73ef17f01f50433
- Risk: high

## Objective
Selection and safe exports for authorized CRM users.

## Required reading
- [AGENTS.md](../../AGENTS.md)
- [ENGINEERING.md](../../ENGINEERING.md)
- [STATE.md](../../STATE.md)
- [Projects specification](../projects-list-redesign.md)
- [Accounts reference](../accounts-list-redesign.md)
- [Contacts reference](../contacts-list-redesign.md)

## Scope
Selected/current-page CSV and branded XLSX, explicit scope, safe spreadsheet data, actual deletion counts, partial failures and retry.

## Out of scope
Global shell, project form redesign (CRM-014), project detail visual redesign, unapproved role changes, schema migrations, new dependencies, production deployment.

## Acceptance criteria
- [x] VIEW permits export
- [x] DELETE independently enforced
- [x] correct filenames/headers
- [x] invalid IDs rejected
- [x] actual affected count
- [x] preserve failed visible selection.

## Verification plan
Node 22; frontend npm ci, npm run build, scoped lint and lint-regression comparison, focused Node tests and Playwright at 360/768/1440, reduced motion and restricted roles; existing Accounts/Contacts regressions. Backend npm test, isolated MySQL and negative authorization tests for affected API behavior. Synthetic data only.

## Evidence and review
- Baseline: 3cc49c0521ad023ab7527ff6b73ef17f01f50433
- Checks: source checkpoint f6c405d; new unit/OOXML, browser and isolated MySQL tests authored. Full runtime, red/green and visual checks NOT RUN locally; CI 46427074699 in_progress.
- Independent review: Pending
- PR/integration evidence: Pending

## Handoff
- Next authorized action: Verify fresh CI, inspect shared export integration and perform final audit.
- Updated: 2026-11-30

## Implemented contract
VIEW grants page-local selection and export; DELETE separate. Branded Projects sheet uses five existing fields; CSV protects spreadsheet formulas and XLSX uses literal inline strings. Selected/current-page filenames explicit, no extra relationship fields exported. Reuse shared export menu/writer with Projects-specific dispatch; coordinate concurrent Opportunities/Campaigns/Tasks changes to these shared files at integration. POST /api/projects/delete retained; bounded nonempty string IDs, deduplicated, live tenant scope, actual affected count. Sequential one-ID writes classify count=1 only as confirmed; failures retained if visible after refresh, clear selection on page clamp. Detail deletion checks affected count. Preview fail-once option tests retry. No migration/dependencies/deployment.

## CI and final audit checkpoint
CI 46427074699 on f6c405d SUCCESS: frontend Node 74/74, browser 58/58, full backend 101/101, focused isolated HTTP and lint/build gates. Acceptance checkboxes refer to automated scoped tests, not final release approval. [Release audit](../projects-list-release-audit.md) records pending blockers and required integration gates. No DONE claim.
