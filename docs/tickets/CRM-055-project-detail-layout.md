# CRM-055 — Project detail layout

- Status: IN_PROGRESS
- Feature/spec: [record-detail-redesign.md](../record-detail-redesign.md)
- Blocked by: None — CRM-054 checkpoint verified at 3be4334
- Owner/session: ChatGPT
- Branch/base revision: feat/unified-record-detail-redesign / cdbaca158ff28deaaf966a86395e29d501f4a55d
- Risk: Standard

## Required reading
AGENTS.md, ENGINEERING.md, STATE.md, DESIGN.md, frontend/DESIGN.md, feature specification, relevant module preview and tests.

## Scope and acceptance
- [ ] Adopt flat layout; preserve status/type/date semantics, task creation, edit/delete, activity and project_id links. No invented owner or metrics.
- [ ] Applicable checks executed with evidence; no permission or behavior regressions.

## Out of scope
Backend, schema, dependencies, auth policy, unrelated modules and production deployment.

## Verification plan
Project preview and existing project browser suite; scoped lint/build. No production writes. Rollback: revert scoped commits.

## Evidence and review
- Baseline: cdbaca158ff28deaaf966a86395e29d501f4a55d
- Checks: NOT RUN
- Independent review: Pending

## Handoff
Next: Verify fresh CI and preview.
Updated 2026-12-03.

## Implementation checkpoint
Shared flat presentation adopted, scoped project shell and host updated, existing project fields, UTC calendar-date helper, API/permissions and modal/deletion behavior retained. Edit is explicit, delete remains in overflow; menu focus assertion updated to actual first menu item, and edit/task open/cancel tests added (no writes). Four desktop highlights, status width/tone, missing/inactive, responsive geometry, disclosure, tab keyboard tests and read-only regressions. Dedicated project browser config and project unit/scoped lint added to same CI workflow; prior opportunity/contact/backend gates retained. Local checkout/runtime not available; no new test passes claimed. Fresh CI required; visual and independent review pending.
