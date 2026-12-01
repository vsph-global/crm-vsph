# CRM-039 — Daily task workspace

- Status: IN_PROGRESS
- Feature/spec: [Tasks workspace](../tasks-redesign.md)
- Blocked by: None; maintainer approved 2026-12-01
- Owner/session: Tasks redesign implementation session
- Branch/base revision: feat/tasks-redesign / dfa9e1fd10198f8c66944957721c22fb028d61aa
- Risk: High (authorization and API queries)

## Objective
Employee or admin can find, create, assign and complete daily work in the new List workspace.

## Required reading
- [AGENTS.md](../../AGENTS.md), [ENGINEERING.md](../../ENGINEERING.md), [PRODUCT.md](../../PRODUCT.md), [STATE.md](../../STATE.md)
- [Tasks spec](../tasks-redesign.md), [Role and task workflow](../CRM_ROLE_AND_TASK_WORKFLOW.md), [CRM-016](CRM-016-task-create-edit.md), both design docs, relevant skills and current source/tests.

## Scope
Role-aware list, scope, validated discovery and totals, deadline grouping, stable pagination, existing composer and details, quick completion, scoped deletion/export, synthetic preview. No new schema.

## Out of scope
Board, inspector redesign, templates, workload aggregation, calendar. No unauthorized deployment, production data or unrelated changes.

## Acceptance criteria
- [ ] Admin creates task for eligible employee; employee self-assigned and cannot retrieve/assign another's tasks.
- [ ] Search, priority/status/due filters, sort, page reset, accurate scoped counts and deadline groups; preserve assigned_to/task_id and legacy API clients.
- [ ] Quick complete sends explicit status and 100%; invalid transitions and restricted roles blocked; mutations handle failures.
- [ ] Existing create/edit/delete/detail/export preserved where allowed; clear current-page selection/export; no stale responses.
- [ ] Development-only preview with synthetic data and role variants; responsive, keyboard, reduced motion and error states.
- [ ] Focused frontend/backend/HTTP/browser tests, CI and independent review recorded.

## Verification plan
Node 22; backend npm test; isolated MySQL RUN_DB_TESTS=1 for affected contracts; frontend npm ci, npm run build, strict scoped lint and baseline lint regression, focused Node and Playwright tests. Check 360/768/1440, keyboard, reduced motion, success/error and role variants. Revert focused change if needed; review migration rollback for CRM-041 separately.

## Evidence and review
- Baseline: dfa9e1fd10198f8c66944957721c22fb028d61aa
- Checks: NOT RUN (planning checkpoint; local git DNS unavailable)
- Acceptance evidence: Pending
- Independent review: Pending
- PR/integration: Pending

## Handoff
- Remaining work: Implement authorized slice, verify and review.
- Next authorized action: Implement CRM-039 only.
- Updated: 2026-12-01
