# CRM-042 — Managerial task management

- Status: BLOCKED
- Feature/spec: [Tasks workspace](../tasks-redesign.md)
- Blocked by: CRM-039, CRM-040 and CRM-041 verified and accepted
- Owner/session: Unassigned
- Branch/base revision: feat/tasks-redesign / dfa9e1fd10198f8c66944957721c22fb028d61aa
- Risk: High (aggregation and bulk mutation)

## Objective
Manager identifies blocked and overdue team work and manages authorized assignments.

## Required reading
- [AGENTS.md](../../AGENTS.md), [ENGINEERING.md](../../ENGINEERING.md), [PRODUCT.md](../../PRODUCT.md), [STATE.md](../../STATE.md)
- [Tasks spec](../tasks-redesign.md), [Role and task workflow](../CRM_ROLE_AND_TASK_WORKFLOW.md), [CRM-016](CRM-016-task-create-edit.md), both design docs, relevant skills and current source/tests.

## Scope
Manager-only scoped workload counts and employee drilldown, authorized bulk actions with partial recovery, explicit safe CSV/XLSX scope, integrated release review.

## Out of scope
Productivity ranking, calendar, new role, deployment. No unauthorized deployment, production data or unrelated changes.

## Acceptance criteria
- [ ] Employees cannot access managerial aggregation endpoints; tenant and assignment restrictions maintained.
- [ ] Counts accurate across pages; per-assignee drilldown reuses list/board.
- [ ] Bulk changes report actual outcomes and retain failures; exports prevent formula injection.
- [ ] Integrated build, lint, tests, browser, visual and independent review evidenced.

## Verification plan
Node 22; backend npm test; isolated MySQL RUN_DB_TESTS=1 for affected contracts; frontend npm ci, npm run build, strict scoped lint and baseline lint regression, focused Node and Playwright tests. Check 360/768/1440, keyboard, reduced motion, success/error and role variants. Revert focused change if needed; review migration rollback for CRM-041 separately.

## Evidence and review
- Baseline: dfa9e1fd10198f8c66944957721c22fb028d61aa
- Checks: NOT RUN (planning checkpoint; local git DNS unavailable)
- Acceptance evidence: Pending
- Independent review: Pending
- PR/integration: Pending

## Handoff
- Remaining work: Wait for dependencies and explicit authorization.
- Next authorized action: None until approved.
- Updated: 2026-12-01
