# CRM-015 — Campaign instant creation

- Status: BLOCKED
- Feature/spec: [Creation experience](../creation-experience.md)
- Blocked by: [CRM-010](CRM-010-contact-quick-create.md) DONE/accepted
- Owner/session: Unassigned
- Branch/base revision: Not assigned; verify current base when claimed
- Risk: standard

## Objective
Use a compact accessible dialog for campaign name and ownership, including existing edit paths.

## Required reading
- [AGENTS.md](../../AGENTS.md)
- [ENGINEERING.md](../../ENGINEERING.md)
- [STATE.md](../../STATE.md)
- [Creation experience](../creation-experience.md)
- [Integration contract](../INTEGRATION_CONTRACT.md) and [role/task workflow](../CRM_ROLE_AND_TASK_WORKFLOW.md) where applicable; trace source, call sites, controllers, and relevant existing tests before editing.

## Scope
Use a compact accessible dialog for campaign name and ownership, including existing edit paths.

## Out of scope
Global shell, schema/stack migration, production deployment, new dependencies, unapproved role/default changes, unrelated redesigns and duplicate detection. Preserve established contracts and accepted behaviors.

## Acceptance criteria
- [ ] Name validation, owner resolution, authorization and list refresh preserved.
- [ ] no changes to campaign delivery or email composition.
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
