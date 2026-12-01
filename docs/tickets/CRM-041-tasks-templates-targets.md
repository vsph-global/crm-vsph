# CRM-041 — Task templates and measurable targets

- Status: BLOCKED
- Feature/spec: [Tasks workspace](../tasks-redesign.md)
- Blocked by: CRM-039 verified and accepted; execute after CRM-040 on same branch
- Owner/session: Unassigned
- Branch/base revision: feat/tasks-redesign / dfa9e1fd10198f8c66944957721c22fb028d61aa
- Risk: High (schema and authorization)

## Objective
Manager creates custom templates; BDE uses a template and records measurable work.

## Required reading
- [AGENTS.md](../../AGENTS.md), [ENGINEERING.md](../../ENGINEERING.md), [PRODUCT.md](../../PRODUCT.md), [STATE.md](../../STATE.md)
- [Tasks spec](../tasks-redesign.md), [Role and task workflow](../CRM_ROLE_AND_TASK_WORKFLOW.md), [CRM-016](CRM-016-task-create-edit.md), both design docs, relevant skills and current source/tests.

## Scope
Tenant-persistent manager-only create/edit/deactivate, active template selection, outreach 10/20 starters, task snapshots, optional quantities/units and relative deadlines, transactional history, additive migration.

## Out of scope
Automatic recurrence, automated CRM activity counters, calendar. No unauthorized deployment, production data or unrelated changes.

## Acceptance criteria
- [ ] Managers alone administer templates; employee direct create/edit/deactivate requests denied.
- [ ] Both roles use active templates with existing assignment constraints; cross-tenant/deactivated use denied.
- [ ] Positive target and nonnegative quantity validated; derived capped percent; allow overachievement and explicit completion after target; corrections audited and concurrent changes protected.
- [ ] Template changes do not alter existing tasks; ordinary tasks compatible; isolated legacy DB migration and rollback reviewed.
- [ ] UI, API, permission and browser tests recorded.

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
