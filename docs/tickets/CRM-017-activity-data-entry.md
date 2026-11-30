# CRM-017 — Activity and communication data-entry consistency

- Status: IN_REVIEW
- Feature/spec: [Creation experience](../creation-experience.md)
- Blocked by: [CRM-010](CRM-010-contact-quick-create.md) accepted foundation; independent review pending
- Owner/session: Creation experience implementation session
- Branch/base revision: feat/creation-experience / 7f25af8b9e736fd977038a8966dfd56beefe73e2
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
- Baseline/implementation revision: 7f25af8b9e736fd977038a8966dfd56beefe73e2
- Checks: Isolated Node v22.16.0 call helper tests 3/3 PASS. Exact reconstructed helper and test matched Git blob hashes b9e614e10020abc337f80c73471f647408249208 and a8852cde96ef60b304b173498ce71d62017c4457; imported requiredActivityFields function copied unchanged from committed contactMotionUtils.js (only required export reconstructed, not full module). No failing baseline run. Full build/lint/browser NOT RUN; fresh git ls-remote failed GitHub DNS resolution.
- Acceptance evidence: dashboard call form now uses shared instant surface, exact linked contact selection, bounded search, retry, field validation, multiline notes, dirty dismissal guard and busy lock. Same POST /api/calls fields; no DNC mutation, follow-up or email delivery added. Production dashboard onSaved/onClose wiring unchanged. Development preview renders actual call form with existing synthetic contact API.
- Independent review: Pending.
- PR/integration evidence: Pending.

## Handoff
- Remaining work/blockers: Run focused helper/lint/browser and complete contact regression suite; independent review.
- Next authorized action: Verify CRM-017 before CRM-018.
- Updated: 2026-11-30

## Surface audit and retain/adapt decisions
| Surface | Decision | Reason |
| --- | --- | --- |
| DashboardCallForm (DashboardLive) | Adapt | Existing simple contact search + call fields fit Instant Create. Retain server contract and dashboard refresh callback. |
| Contact Log a call / follow-up / DNC (ConDetailView, CallOutcomeFields) | Retain | Established atomic follow-up and explicit DNC opt-in, validation and animation. |
| Contact task creation / ContactTaskEditor | Retain | Existing assignment, local time and work-state rules; CRM-016 reviewed separately. |
| Note, meeting, manual email/LinkedIn log (EntryFields) | Retain | Workflow-specific fields, explicit manual-only semantics and retained drafts in contact workspace. |
| Edit/delete activity (EntryCorrectionDialog) | Retain | Revision-checked audit trail and destructive confirmation; not a generic create. |
| Contact email (ActivityComposerDialog, EmailPreview, EmailAttachments) | Retain | Fullscreen preview, attachment limits and saved-state behavior previously approved; no generic wrapper migration. |
| CampaignEmailComposer and history | Retain | Recipient selection and separate send confirmation; delivery risk outside this UI-only scope. |
| Dashboard preview mock destinations | Retain | Existing reporting preview remains independent. Added opt-in actual call component test harness; does not claim live dashboard integration tested. |
No new endpoints, dependencies, or live sends. Existing contact workflow regressions must be rerun.

Maintainer authorized CRM-018. Pasted output is from 7f25af8 (CRM-016), not a7a8089; no new activity test evidence. Keep IN_PROGRESS pending combined verification.

## Maintainer verification — b565a99
User local logs: build PASS (850.99 kB chunk warning); contact/activity/template scoped lint PASS; activity 3/3, template 3/3, team 3/3, fixture 26/26; focused browser 7/8 (all CRM-017/018 five cases PASS; two CRM-019 invitation cases PASS, access reopen failed); backend roles-tasks 8/8 PASS. Team scoped lint failed react-hooks/refs in EmployeeAccessModal. Independent review and full regression pending.
