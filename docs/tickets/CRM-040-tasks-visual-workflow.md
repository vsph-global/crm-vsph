# CRM-040 — Visual workflow management

- Status: IN_REVIEW
- Feature/spec: [Tasks workspace](../tasks-redesign.md)
- Blocked by: None; CRM-039 verified and accepted (CI 46597539273)
- Owner/session: Tasks redesign implementation session
- Branch/base revision: feat/tasks-redesign / 2b93ecc16bcde148473cf350199a14708a906d31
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
- [x] List and board share records and filters; lane counts accurate beyond first page.
- [x] Valid moves persist; disallowed transitions and unauthorized edits rejected; failure rollback and accessible move control.
- [x] Inspector preserves deep links and work notes, progress, permitted contact context; completed display consistent without historical rewrite.
- [x] Motion, responsive, browser and API regression checks recorded.

## Verification plan
Node 22; backend npm test; isolated MySQL RUN_DB_TESTS=1 for affected contracts; frontend npm ci, npm run build, strict scoped lint and baseline lint regression, focused Node and Playwright tests. Check 360/768/1440, keyboard, reduced motion, success/error and role variants. Revert focused change if needed; review migration rollback for CRM-041 separately.

## Evidence and review
- Baseline: dfa9e1fd10198f8c66944957721c22fb028d61aa
- Baseline CI 46597539273: PASS for CRM-039. Implementation source checkpoint 81e1d1b; CRM-040 integrated checks pending. Local checkout previously blocked by DNS.
- Source evidence: URL-backed List/Board toggle; same filters/scope/revision; each of four lanes queries 5 records and server total independently, clamps page, exposes independent errors/retry. Native desktop drag and accessible select alternative; server-confirmed moves, unchanged card on failure, explicit completion sets 100%. No schema or endpoint changes. Native modal side inspector with role-gated existing composer, work status/progress/note and permitted employee self-reschedule; activity and permission-gated linked contact using existing contact endpoint. Legacy TaskDetailView preserved for other entrypoints. Tests added for scope, lane totals, status moves, failed writes, drag, inspector, contact grant, mobile and reduced motion. Browser, API and independent review not yet verified.
- CI [46600297392](https://github.com/ThunderKhan/crm-vsph/actions/runs/46600297392) at 6754d04: SUCCESS. Maintainer reported local checks and visual audit GREEN and authorized CRM-041. Separate independent review remains pending for integration.
- Independent review: Pending (maintainer acceptance recorded)
- PR/integration: Pending

## Handoff
- Remaining work: Independent integrated release review.
- Next authorized action: CRM-041 authorized; CRM-042 remains blocked.
- Updated: 2026-12-01
