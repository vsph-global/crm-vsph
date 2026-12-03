# CRM-055 — Project detail layout

- Status: IN_REVIEW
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
- Checks: PASS (automated checkpoint; see below)
- Independent review: Pending

## Handoff
Next: Integrated review and maintainer visual acceptance.
Updated 2026-12-03.

## Implementation checkpoint
Shared flat presentation adopted, scoped project shell and host updated, existing project fields, UTC calendar-date helper, API/permissions and modal/deletion behavior retained. Edit is explicit, delete remains in overflow; menu focus assertion updated to actual first menu item, and edit/task open/cancel tests added (no writes). Four desktop highlights, status width/tone, missing/inactive, responsive geometry, disclosure, tab keyboard tests and read-only regressions. Dedicated project browser config and project unit/scoped lint added to same CI workflow; prior opportunity/contact/backend gates retained. Local checkout/runtime not available; no new test passes claimed. Fresh CI required; visual and independent review pending.

## CI failure correction — 2026-12-03
Run [47053610710](https://github.com/ThunderKhan/crm-vsph/actions/runs/47053610710) at `9aada3b`: backend, frontend production build, contact unit tests, contact strict lint, preview isolation, repository lint regression and all 118 browser tests (88 contact + 13 opportunity + 17 project) passed. Expanded module strict lint failed on the inherited ProjectDetailView synchronous setLoading(true) in an effect (react-hooks/set-state-in-effect); subsequent module unit commands were not reached. Correct using the already verified OpportunityDetail keyed-mount pattern: initialize loading with the record ID; unmount when closed and key inner component by record ID; update data/loading only in asynchronous request callbacks, ignore obsolete responses on cleanup, verify response ID before display. Preserve unavailable state and return navigation. Add a browser regression for reopening another project after Activity, requiring the new identity and default Details selection. No lint suppressions or test weakening. Fresh CI required; no local runtime/lint evidence. Keep IN_PROGRESS.

## Automated checkpoint verified
Run [47058306460](https://github.com/ThunderKhan/crm-vsph/actions/runs/47058306460) SUCCESS at `bf10af36a682ce3d3e131e13dd7309c7e1d88f37`: 98 frontend unit checks, 88 Contact + 13 Opportunity + 18 Project Chromium checks, 147 backend/DB checks; total 364 passing, zero unit skips. Strict lint, lint regression, production build and Contact fixture isolation passed. User authorized CRM-056. Keep IN_REVIEW until integrated and maintainer visual acceptance.
