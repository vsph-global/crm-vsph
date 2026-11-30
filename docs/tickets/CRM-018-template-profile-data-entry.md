# CRM-018 — Email templates and miscellaneous record editors

- Status: IN_REVIEW
- Feature/spec: [Creation experience](../creation-experience.md)
- Blocked by: [CRM-010](CRM-010-contact-quick-create.md) accepted contact foundation
- Owner/session: Creation experience implementation session
- Branch/base revision: feat/creation-experience / a7a8089602f1f737154b87b905e7307d0650ea19
- Risk: standard

## Objective
Audit and adapt email template create/edit, profile settings and other inline data-entry forms identified by source and route inventory.

## Required reading
- [AGENTS.md](../../AGENTS.md)
- [ENGINEERING.md](../../ENGINEERING.md)
- [STATE.md](../../STATE.md)
- [Creation experience](../creation-experience.md)
- [Integration contract](../INTEGRATION_CONTRACT.md) and [role/task workflow](../CRM_ROLE_AND_TASK_WORKFLOW.md) where applicable; trace source, call sites, controllers, and relevant existing tests before editing.

## Scope
Audit and adapt email template create/edit, profile settings and other inline data-entry forms identified by source and route inventory.

## Out of scope
Global shell, schema/stack migration, production deployment, new dependencies, unapproved role/default changes, unrelated redesigns and duplicate detection. Preserve established contracts and accepted behaviors.

## Acceptance criteria
- [ ] Template name/subject/body and HTML/text semantics preserved.
- [ ] profile update permissions and errors unchanged.
- [ ] document all remaining form surfaces and intentional exceptions.
- [ ] Verify relevant success/failure, keyboard, responsive and restricted-role cases; record actual evidence and review.

## Verification plan
Frontend npm ci, npm run build, npm run lint (compare inherited findings), npm run lint:contact where affected, relevant Node tests and isolated Playwright browser tests using synthetic data. Backend npm test and isolated DB/negative authorization tests where risk or affected contract warrants. Inspect 360/768/1440px and reduced motion. Preserve existing API; rollback by reverting isolated slice. 

## Evidence and review
- Baseline/implementation revision: a7a8089602f1f737154b87b905e7307d0650ea19
- Checks: Isolated Node 22.16.0 helper 3/3 PASS; exact tested files matched Git blobs 9f5fbcef6b526ecd2701415e6fe378df2cc1458a and c6f92dcbb92be8806d570e2c34b1dcd666aa509f. No failing baseline executed. Integrated build/lint/fixture/browser checks and profile persistence in actual browser pending.
- Acceptance evidence: Shared native expanded template editor, HTML/text/default semantics unchanged, cursor insertion, dirty guard, save lock, inline errors, CONTACTS create/edit/delete UI guards matching existing routes. Profile remains inline with accurate browser-local scope, dirty reload protection and visible storage failures. Opt-in preview adapter never writes real localStorage. No send or backend changes.
- Independent review: Pending.
- PR/integration evidence: Pending.

## Handoff
- Remaining work/blockers: Verify CRM-017 and CRM-018 together; independent review and full regression pending.
- Next authorized action: Run focused checks before employee invitation/access slice.
- Updated: 2026-11-30

## Inventory decisions
Template inline creation inside campaign email composer retained in CRM-017 (communication-specific confirmation/recipient workflow); profile stays inline, task progress stays inline, dashboard target and custom date range stay specialized; contact search/filter, login/invite acceptance unchanged (CRM-021 review); Team invitations/access CRM-019 and platform forms CRM-020. No HTML rendering added to template editor; raw source never executed. Existing default-template controller updates other defaults separately from record creation/update; atomicity review separate from UI scope.

## Maintainer verification — b565a99
User local logs: build PASS (850.99 kB chunk warning); contact/activity/template scoped lint PASS; activity 3/3, template 3/3, team 3/3, fixture 26/26; focused browser 7/8 (all CRM-017/018 five cases PASS; two CRM-019 invitation cases PASS, access reopen failed); backend roles-tasks 8/8 PASS. Team scoped lint failed react-hooks/refs in EmployeeAccessModal. Independent review and full regression pending.
