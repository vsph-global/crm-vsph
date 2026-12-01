# CRM-042 — Managerial task management

- Status: IN_REVIEW
- Feature/spec: [Tasks workspace](../tasks-redesign.md)
- Blocked by: None for implementation; maintainer explicitly authorized progression after CRM-041 green CI. Release review pending.
- Owner/session: Tasks redesign implementation session
- Branch/base revision: feat/tasks-redesign / a7843b7a560da134572b18d8a85fee28279521da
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
- Baseline CRM-041 CI 46603852507: SUCCESS. Source checkpoints 19e3560 and de17ab5; integrated CI pending. Local full checkout previously blocked by DNS.
- Source: organization-manager-only GET /api/tasks/workload, explicit tenant scope, bounded member pagination, name search, database status/deadline groups across all tasks, zero-task and inactive members, unassigned active count and drilldown. Organization totals include historical assignments, member table excludes deleted users. Overdue/status drilldowns use existing list/board filters. No ranking, score or new schema.
- Current list page only (max 20), role-aware selection; bulk reassignment, priority, status and deletion reuse per-task API and expected revision, preserve individual failure outcomes and visible failed selection, no optimistic success. Admin source-assignee guard closes pre-existing reassignment bypass and protects manager-owned deletion. Target completion remains enforced. CSV export is explicit current task/member page, safeTaskCell neutralizes formula prefixes; no XLSX dependency added.
- Added unit, isolated HTTP and Playwright coverage for workload scope, cross-page counts, unassigned, stale revisions, hierarchy, partial failures, drilldown, mobile and export. New CI, local runtime and independent review pending.
- CI [46607018363](https://github.com/ThunderKhan/crm-vsph/actions/runs/46607018363) at 87cb54a: frontend SUCCESS, migration and other dedicated backend suites PASS; Task HTTP regression failed in dedicated and full suite at task-workspace.db.test.js:125 (expected 200, received 400). Root cause: test appended a second limit parameter to a URL already containing limit=1. Corrected test builder to emit a single pagination key, separately tests invalid maximum and duplicate keys, preserves all existing workload and authorization assertions. No product or schema changes. Fresh CI pending.
- Corrective CI [46610327024](https://github.com/ThunderKhan/crm-vsph/actions/runs/46610327024) at 0216c1b SUCCESS, 131/131 backend, 160/160 creation unit, 14/14 Tasks browser, 104 related browser tests. Upstream Campaigns merge 1c4fa6d reconciled in shared preview routes and state, preserving both feature sets. Integrated CI includes Campaigns browser and scoped lint; shared historical pre-template database baseline verified byte-identical to the former branch-specific baseline. Fresh integrated CI and local/visual acceptance pending.
- Independent review: Pending
- PR/integration: Pending

## Handoff
- Remaining work: Verify CI, local/visual acceptance for CRM-041/042 and independent integrated release review; reconcile upstream Campaigns changes, plan migration/deployment separately.
- Next authorized action: Verify CRM-042 only; CRM-043 remains deferred. No merge or deployment authorization.
- Updated: 2026-12-01
