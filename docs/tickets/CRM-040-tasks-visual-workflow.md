# CRM-040 — Visual workflow management

- Status: BLOCKED
- Feature/spec: [Tasks workspace](../tasks-redesign.md)
- Blocked by: CRM-039 CI verification (maintainer acceptance and progression authorization received 2026-12-01; browser failure and cancelled backend job unresolved)
- Owner/session: Unassigned
- Branch/base revision: feat/tasks-redesign / dfa9e1fd10198f8c66944957721c22fb028d61aa
- Risk: Standard

## Objective
Users switch between list and board and manage task state in contextual inspector.

## Required reading
- [AGENTS.md](../../AGENTS.md), [ENGINEERING.md](../../ENGINEERING.md), [PRODUCT.md](../../PRODUCT.md), [STATE.md](../../STATE.md)
- [Tasks spec](../tasks-redesign.md), [Role and task workflow](../CRM_ROLE_AND_TASK_WORKFLOW.md), [CRM-016](CRM-016-task-create-edit.md), both design docs, relevant skills and current source/tests.

## Scope
Four status columns, bounded lane loading and counts, shared filters, permitted drag/drop and keyboard alternative, inspector with details and activity, rollback on failed updates.

## Out of scope
Templates, new status enum, calendar, new role. No unauthorized deployment, production data or unrelated changes.

## Acceptance criteria
- [ ] List and board share records and filters; lane counts accurate beyond first page.
- [ ] Valid moves persist; disallowed transitions and unauthorized edits rejected; failure rollback and accessible move control.
- [ ] Inspector preserves deep links and work notes, progress, permitted contact context; completed display consistent without historical rewrite.
- [ ] Motion, responsive, browser and API regression checks recorded.

## Verification plan
Node 22; backend npm test; isolated MySQL RUN_DB_TESTS=1 for affected contracts; frontend npm ci, npm run build, strict scoped lint and baseline lint regression, focused Node and Playwright tests. Check 360/768/1440, keyboard, reduced motion, success/error and role variants. Revert focused change if needed; review migration rollback for CRM-041 separately.

## Evidence and review
- Baseline: dfa9e1fd10198f8c66944957721c22fb028d61aa
- Checks: NOT RUN (planning checkpoint; local git DNS unavailable)
- Acceptance evidence: Pending
- Independent review: Pending
- PR/integration: Pending

## Handoff
- Remaining work: Wait for verified CRM-039 corrective CI. Authorization for CRM-040 received; no implementation started.
- Next authorized action: Start CRM-040 after dependency verification; retain single feature branch.
- Updated: 2026-12-01
