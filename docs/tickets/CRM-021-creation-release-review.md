# CRM-021 — Cross-CRM data-entry release verification

- Status: BLOCKED
- Feature/spec: [Creation experience](../creation-experience.md)
- Blocked by: [CRM-010](CRM-010-contact-quick-create.md) DONE/accepted, [CRM-011](CRM-011-contact-advanced-create.md) DONE/accepted, [CRM-012](CRM-012-account-create-edit.md) DONE/accepted, [CRM-013](CRM-013-opportunity-create-edit.md) DONE/accepted, [CRM-014](CRM-014-project-create-edit.md) DONE/accepted, [CRM-015](CRM-015-campaign-create-edit.md) DONE/accepted, [CRM-016](CRM-016-task-create-edit.md) DONE/accepted, [CRM-017](CRM-017-activity-data-entry.md) DONE/accepted, [CRM-018](CRM-018-template-profile-data-entry.md) DONE/accepted, [CRM-019](CRM-019-employee-invitation-access.md) DONE/accepted, [CRM-020](CRM-020-platform-admin-forms.md) DONE/accepted
- Owner/session: Unassigned
- Branch/base revision: Not assigned; verify current base when claimed
- Risk: standard

## Objective
Verify all inventoried entry points, remove unused legacy primitives only if proven safe, and document intentionally retained forms.

## Required reading
- [AGENTS.md](../../AGENTS.md)
- [ENGINEERING.md](../../ENGINEERING.md)
- [STATE.md](../../STATE.md)
- [Creation experience](../creation-experience.md)
- [Integration contract](../INTEGRATION_CONTRACT.md) and [role/task workflow](../CRM_ROLE_AND_TASK_WORKFLOW.md) where applicable; trace source, call sites, controllers, and relevant existing tests before editing.

## Scope
Verify all inventoried entry points, remove unused legacy primitives only if proven safe, and document intentionally retained forms.

## Out of scope
Global shell, schema/stack migration, production deployment, new dependencies, unapproved role/default changes, unrelated redesigns and duplicate detection. Preserve established contracts and accepted behaviors.

## Acceptance criteria
- [ ] Every inventory entry has migrate/retain evidence.
- [ ] build, scoped lint, inherited lint comparison, applicable backend and browser checks pass.
- [ ] 360/768/1440 viewport, keyboard, reduced motion, errors, restricted roles and rollback covered.
- [ ] independent review and stakeholder acceptance recorded.
- [ ] Verify relevant success/failure, keyboard, responsive and restricted-role cases; record actual evidence and review.

## Verification plan
Frontend npm ci, npm run build, npm run lint (compare inherited findings), npm run lint:contact where affected, relevant Node tests and isolated Playwright browser tests using synthetic data. Backend npm test and isolated DB/negative authorization tests where risk or affected contract warrants. Inspect 360/768/1440px and reduced motion. Preserve existing API; rollback by reverting isolated slice. 

## Evidence and review
- Baseline/implementation revision: Not recorded
- Checks: NOT RUN.
- Acceptance evidence: Pending.
- Independent review: Pending.
- PR/integration evidence: Pending.

## Handoff
- Remaining work/blockers: Wait for blocking ticket evidence; confirm current source and permissions.
- Next authorized action: Claim after dependencies are accepted and scope confirmed.
- Updated: 2026-11-30
