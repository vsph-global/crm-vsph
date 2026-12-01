# CRM-041 — Task templates and measurable targets

- Status: IN_REVIEW
- Feature/spec: [Tasks workspace](../tasks-redesign.md)
- Blocked by: None; CRM-040 CI and maintainer acceptance recorded
- Owner/session: Tasks redesign implementation session
- Branch/base revision: feat/tasks-redesign / 6754d047866ee974a6e2bae9843085fdad35311c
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
- Baseline CI 46600297392 SUCCESS; CRM-041 source commits 87d0457, 26e8b79, a44f860. Integrated CI pending; local full checkout unavailable previously.
- Source: tenant-scoped template list/create/patch, explicit organization manager guard, active-only employee listing and use. Six immutable starter presets (including outreach 10 and 20) are exposed rather than inserted into every tenant; custom templates persist and may be deactivated/reactivated. Template snapshot authoritative for name/subject/description/category/priority/target/unit, optional due date override; default relative due days are elapsed 24-hour periods. No automatic recurrence or CRM event tracking.
- Quantity is bounded integer 0–1 billion; target positive; percentage floor capped at 100; completion explicit and blocked below target; correction below target requires reopen. CAS revision on all task updates, expected revision required for quantity updates, atomic activity history and status. No automatic backfill.
- Migration 20261201133000_task_templates_targets additive; CI bootstraps exact CRM-040 baseline, creates an ordinary task/history, applies new migration and checks parity + preservation. Rollback: keep expanded nullable columns/table and deploy compatible prior code only after disabling target workflows; prior backend does not enforce target invariants so do not roll back while measured tasks remain writable. Prefer forward fix; destructive down migration explicitly not authorized. No production execution.
- Preview catalog, creation, inspector, list and board quantity display; browser and isolated HTTP tests cover role/cross-tenant restrictions, snapshot, deactivation, invalid quantity, explicit completion, concurrent conflict and history. Fresh checks and visual/independent review pending.
- CI [46603852507](https://github.com/ThunderKhan/crm-vsph/actions/runs/46603852507) at a7843b7: both jobs SUCCESS. Actual logs confirm 129/129 backend tests, 158/158 creation suite, Tasks browser 10/10, all related browser suites, exact migration schema parity and preservation of pre-migration ordinary task/history. Maintainer explicitly authorized CRM-042; local/visual CRM-041 acceptance not separately reported.
- Independent review: Pending
- PR/integration: Pending

## Handoff
- Remaining work: Verify migration and full CI, local preview and independent review; address regressions.
- Next authorized action: CRM-042 implementation authorized; keep CRM-041 local/visual and independent review outstanding.
- Updated: 2026-12-01
