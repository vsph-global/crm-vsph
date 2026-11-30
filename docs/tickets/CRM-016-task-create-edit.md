# CRM-016 — Task composer and task edit parity

- Status: BLOCKED
- Feature/spec: [Creation experience](../creation-experience.md)
- Blocked by: [CRM-010](CRM-010-contact-quick-create.md) DONE/accepted
- Owner/session: Unassigned
- Branch/base revision: Not assigned; verify current base when claimed
- Risk: standard

## Objective
Migrate task creation and ordinary task editing to compact composer; review contact task editor and dashboard/task entry points for parity.

## Required reading
- [AGENTS.md](../../AGENTS.md)
- [ENGINEERING.md](../../ENGINEERING.md)
- [STATE.md](../../STATE.md)
- [Creation experience](../creation-experience.md)
- [Integration contract](../INTEGRATION_CONTRACT.md) and [role/task workflow](../CRM_ROLE_AND_TASK_WORKFLOW.md) where applicable; trace source, call sites, controllers, and relevant existing tests before editing.

## Scope
Migrate task creation and ordinary task editing to compact composer; review contact task editor and dashboard/task entry points for parity.

## Out of scope
Global shell, schema/stack migration, production deployment, new dependencies, unapproved role/default changes, unrelated redesigns and duplicate detection. Preserve established contracts and accepted behaviors.

## Acceptance criteria
- [ ] Preserve assignment restrictions, due date, status, priority, progress and existing server permissions.
- [ ] do not change manager-assigned deadline rules.
- [ ] contact task editor and other entry points remain functional.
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
