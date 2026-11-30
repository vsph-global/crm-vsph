# CRM-016 — Task composer and task edit parity

- Status: IN_REVIEW
- Feature/spec: [Creation experience](../creation-experience.md)
- Blocked by: [CRM-010](CRM-010-contact-quick-create.md) accepted foundation, independent review pending
- Owner/session: Creation experience implementation session
- Branch/base revision: feat/creation-experience / d73137740f51d53ebf48be0e39690aabfd8fb268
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
- Baseline/implementation revision: d73137740f51d53ebf48be0e39690aabfd8fb268
- Checks: Isolated Node v22.16.0 helper suite 3/3 PASS (Asia/Kolkata); reconstructed source and test verified against committed Git blob hashes 05fd801aa52db39141ffedcc0e98ebb1270886ad and 077d9ef233aac3ba066b8c04d73612e4e3ee0638. Build, lint, fixture and browser NOT RUN: git ls-remote failed DNS resolution for github.com. No red/green baseline executed.
- Acceptance evidence: standalone shared instant composer used by Tasks, TaskDetailView and ProjectDetailView; dashboard New Task link still routes to Tasks. Existing contact-specific editor and reschedule/work-state paths preserved, not migrated; standalone uses same local date/time semantics and omits unchanged edit fields to preserve precise deadlines/audit history. Employee creation omits assignment/status/progress (server defaults); admin must choose employee rather than unsupported self-assignment; organization owner can self-assign and select existing permitted roles. No backend changes.
- Independent review: Pending.
- PR/integration evidence: Pending.

## Handoff
- Remaining work/blockers: Verify role variants, create/edit, due-date preservation, existing contact task editor and project-detail entry, then independent review.
- Next authorized action: Run verification gates before CRM-017.
- Updated: 2026-11-30

Opt-in task list preview adds standalone create/edit, role variants and progress audit simulation without altering default contact fixture rules. Three browser regressions and one fixture test authored. Runtime verification pending. Preview permission behavior is synthetic, not a server authorization test.

## Maintainer verification — 7f25af8
User local output: build PASS (846.39 kB chunk warning), strict task/contact lint PASS, task 3/3, fixture 25/25, focused browser 3/3 PASS (14.0s). Full 65-case integrated suite and independent review pending. Maintainer approves next slice.
