# CRM-031 — Project discovery

- Status: IN_REVIEW
- Feature/spec: [Projects listing](../projects-list-redesign.md)
- Blocked by: None — foundation CI 46420019573 SUCCESS; progression authorized
- Owner/session: Projects redesign session
- Branch/base revision: feat/projects-redesign / 3cc49c0521ad023ab7527ff6b73ef17f01f50433
- Risk: high

## Objective
Project discovery for authorized CRM users.

## Required reading
- [AGENTS.md](../../AGENTS.md)
- [ENGINEERING.md](../../ENGINEERING.md)
- [STATE.md](../../STATE.md)
- [Projects specification](../projects-list-redesign.md)
- [Accounts reference](../accounts-list-redesign.md)
- [Contacts reference](../contacts-list-redesign.md)

## Scope
All/Active/Inactive views, type/status/location/date filters, stable sorting, bounded query inputs, existing client compatibility.

## Out of scope
Global shell, project form redesign (CRM-014), project detail visual redesign, unapproved role changes, schema migrations, new dependencies, production deployment.

## Acceptance criteria
- [x] Server-side combined filters across dataset
- [x] invalid query rejected
- [x] null values honest
- [x] deterministic ordering
- [x] tenant isolation
- [ ] stale response handling.

## Verification plan
Node 22; frontend npm ci, npm run build, scoped lint and lint-regression comparison, focused Node tests and Playwright at 360/768/1440, reduced motion and restricted roles; existing Accounts/Contacts regressions. Backend npm test, isolated MySQL and negative authorization tests for affected API behavior. Synthetic data only.

## Evidence and review
- Baseline: 3cc49c0521ad023ab7527ff6b73ef17f01f50433
- Checks: isolated Node 22.16.0 query helper tests 4/4 PASS after stub failed 4/4; local checkout DNS blocked. Exact local helper/test blob hashes matched 0a893cb and d61ad08. Full build/lint/browser/DB tests NOT RUN locally; fresh branch CI required.
- Independent review: Pending
- PR/integration evidence: Pending

## Handoff
- Next authorized action: Verify fresh CI, exact source and UI; independent review pending.
- Updated: 2026-11-30

## Implemented contract
- GET /api/projects retains page=1/limit=20 defaults, legacy limit=100 picker, response and unknown query handling; scalar bounds max limit 1000, offset 1000000, search/location 200 chars. Server-authenticated scope and deleted predicate are unchanged; query tenant IDs ignored. Invalid recognized parameters return 400.
- Optional sort created_desc/created_asc/name_asc/name_desc/date_asc/date_desc/updated_desc with project_id tie-breaker; date sort follows MySQL null ordering. Type INBOUND/OUTBOUND/unset, status ACTIVE/INACTIVE/unset, location substring, dateFrom/dateTo ISO calendar dates inclusive UTC; no due-date inference. Search remains name/location. Date range excludes unset dates. All/Active/Inactive and status filter share state; no duplicate conflicting views.
- Filter reveal, chips, reset, focus restore, invalid-date state, stable selection reset and existing stale-response suppression. No new dependencies, schema changes or global CSS edits. Legacy relationship counts preserved until CRM-032; they are not rendered.

## Browser regression checkpoint
- CI [46421993076](https://github.com/ThunderKhan/crm-vsph/actions/runs/46421993076) on 1739897: FAILURE. Projects Playwright 4/5 passed; compound discovery test timed out at line 25 locating Filter after Active was selected. Build, scoped and full lint regression, unit tests, Accounts and Contacts browser regressions, isolated MySQL HTTP project/account and full backend checks passed.
- Source inspection: Filter text was immediately followed by a count with its own dynamic aria-label; the compound test combined a role locator with a text filter. Candidate fix explicitly names the button Filter and exposes the count through its accessible description (singular/plural), while retaining the visual count. Regression asserts stable accessible name, description, open state and all original compound filtering outcomes. No backend, CSS, timeout or skip changes. Exact browser accessibility tree unavailable; root-cause hypothesis requires fresh CI. Local browser execution unavailable; new CI pending.

## Verification checkpoint
CI [46423009463](https://github.com/ThunderKhan/crm-vsph/actions/runs/46423009463) on 3ba9b15: SUCCESS; frontend and backend jobs passed, including Projects/Accounts/Contacts browser tests. User authorized CRM-032. Independent review and visual acceptance remain pending.

## Final audit checkpoint
[Release audit](../projects-list-release-audit.md) records observed CI, source findings and unresolved review/integration gates. No DONE claim; real form smoke and delayed-response regression remain pending where applicable.
