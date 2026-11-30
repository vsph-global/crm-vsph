# CRM-017 — Activity and communication data-entry consistency

- Status: BLOCKED
- Feature/spec: [Creation experience](../creation-experience.md)
- Blocked by: [CRM-010](CRM-010-contact-quick-create.md) DONE/accepted
- Owner/session: Unassigned
- Branch/base revision: Not assigned; verify current base when claimed
- Risk: standard

## Objective
Audit and selectively align dashboard call form, contact activity composer, call/note/meeting/task/email fields and campaign email composer where design changes are beneficial.

## Required reading
- [AGENTS.md](../../AGENTS.md)
- [ENGINEERING.md](../../ENGINEERING.md)
- [STATE.md](../../STATE.md)
- [Creation experience](../creation-experience.md)
- [Integration contract](../INTEGRATION_CONTRACT.md) and [role/task workflow](../CRM_ROLE_AND_TASK_WORKFLOW.md) where applicable; trace source, call sites, controllers, and relevant existing tests before editing.

## Scope
Audit and selectively align dashboard call form, contact activity composer, call/note/meeting/task/email fields and campaign email composer where design changes are beneficial.

## Out of scope
Global shell, schema/stack migration, production deployment, new dependencies, unapproved role/default changes, unrelated redesigns and duplicate detection. Preserve established contracts and accepted behaviors.

## Acceptance criteria
- [ ] Existing contact activity and email preview/attachments behavior remains intact.
- [ ] no live delivery in tests.
- [ ] no unnecessary wizard or blanket changes to already accepted surfaces.
- [ ] document retain/adapt decision for each.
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
