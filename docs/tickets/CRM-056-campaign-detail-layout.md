# CRM-056 — Campaign detail layout

- Status: IN_PROGRESS
- Feature/spec: [record-detail-redesign.md](../record-detail-redesign.md)
- Blocked by: None — CRM-054 checkpoint verified at 3be4334
- Owner/session: ChatGPT
- Branch/base revision: feat/unified-record-detail-redesign / cdbaca158ff28deaaf966a86395e29d501f4a55d
- Risk: Standard

## Required reading
AGENTS.md, ENGINEERING.md, STATE.md, DESIGN.md, frontend/DESIGN.md, feature specification, relevant module preview and tests.

## Scope and acceptance
- [ ] Adopt flat layout; preserve Details, Contacts, Opportunities and Activity, permission-aware counts, links, edit/delete/contact creation. Distinguish zero, unavailable and restricted.
- [ ] Applicable checks executed with evidence; no permission or behavior regressions.

## Out of scope
Backend, schema, dependencies, auth policy, unrelated modules and production deployment.

## Verification plan
Campaign preview and existing campaign browser suite; scoped lint/build. No production writes. Rollback: revert scoped commits.

## Evidence and review
- Baseline: cdbaca158ff28deaaf966a86395e29d501f4a55d
- Checks: NOT RUN
- Independent review: Pending

## Handoff
Next: Verify fresh CI, then integrated QA.
Updated 2026-12-03.

## Implementation checkpoint
Shared flat record header, four highlights, permission-filtered tabs, disclosure group, 300px context and responsive relationship rows; preserve count helper and distinct zero/unavailable/restricted labels, existing relationship data (no invented links/status), confirmed-delete helper, edit/contact modal and Activity. Campaigns retains local selection (no URL changes); CSS :has on campaign-only shell with direct detail-host selector and scroll reset on entry, leaving listing and email history untouched. Keyed record mount and response-ID guard prevent stale results. Six focused browser cases added (four widths, count/role states, forms), existing suite plus campaign unit/email-history gates added without dropping previous checks. No backend, dependencies or schema changes. Local checkout/runtime unavailable; fresh CI pending and independent/visual review outstanding.
