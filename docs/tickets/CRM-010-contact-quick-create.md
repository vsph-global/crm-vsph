# CRM-010 — Quick-create contact and shared creation surface

- Status: IN_PROGRESS
- Feature/spec: [Creation experience](../creation-experience.md)
- Blocked by: None (approved scope, verified synchronized base)
- Owner/session: Creation experience implementation session
- Branch/base revision: feat/creation-experience / f59a9ff5c10d73a7d230f1d9863e48e76d613a59
- Risk: standard

## Objective
Create contacts from every existing AddContactModal entry point using a compact accessible panel, shared with future modules. Keep original form available via expansion, preserve existing state and POST payload.

## Required reading
- [AGENTS.md](../../AGENTS.md)
- [ENGINEERING.md](../../ENGINEERING.md)
- [STATE.md](../../STATE.md)
- [Creation experience](../creation-experience.md)
- [Integration contract](../INTEGRATION_CONTRACT.md) and [role/task workflow](../CRM_ROLE_AND_TASK_WORKFLOW.md) where applicable; trace source, call sites, controllers, and relevant existing tests before editing.

## Scope
Create contacts from every existing AddContactModal entry point using a compact accessible panel, shared with future modules. Keep original form available via expansion, preserve existing state and POST payload.

## Out of scope
Global shell, schema/stack migration, production deployment, new dependencies, unapproved role/default changes, unrelated redesigns and duplicate detection. Preserve established contracts and accepted behaviors.

## Acceptance criteria
- [ ] Quick view has names, contact channels, company and job information.
- [ ] expanded view retains every existing control and draft across mode changes.
- [ ] existing contact edit/campaign assignment unchanged.
- [ ] cancel confirms dirty drafts.
- [ ] failed save retains data and prevents duplicate in-flight submissions.
- [ ] actual CRM list and account context refresh correctly.
- [ ] Verify relevant success/failure, keyboard, responsive and restricted-role cases; record actual evidence and review.

## Verification plan
Frontend npm ci, npm run build, npm run lint (compare inherited findings), npm run lint:contact where affected, relevant Node tests and isolated Playwright browser tests using synthetic data. Backend npm test and isolated DB/negative authorization tests where risk or affected contract warrants. Inspect 360/768/1440px and reduced motion. Preserve existing API; rollback by reverting isolated slice. 

## Evidence and review
- Baseline/implementation revision: f59a9ff5c10d73a7d230f1d9863e48e76d613a59
- Checks: Node 22.16.0 isolated account-option unit test: initial deliberately incomplete filtering implementation 0/3; corrected helper 3/3 PASS (local copy; helper blob d2092a8a268431177651a3bed8a6aa292871d42f and repository test blob 2d517d820c4dcdd5f3a605af8431aef91583704a matched remote content; full repo suite NOT RUN). Browser regression authored against existing synthetic preview; runtime not executable in this checkout. Fresh git ls-remote failed DNS resolution.
- Acceptance evidence: Source implementation checkpoint: creation-only native side panel and quick/expanded view reuse existing ContactForm state and submit path; new browser cases authored. Follow-up adds ID-based filtered lookup shared across modes, explicit mode focus, expanded field errors, optional lookup recovery, creation-only disabled/inert field group while saving (edit DOM retained) and view-only synthetic preview. Account detail caller preserves defaultAccountId and refreshes account via its existing success callback. Runtime acceptance, account-linked browser coverage and full build/lint remain pending.
- Independent review: Pending.
- PR/integration evidence: Pending.

## Handoff
- Remaining work/blockers: Complete and verify first slice; full runtime checkout unavailable. Execute authored expanded-focus, retry and restricted-role browser tests; verify account-linked entry against isolated account fixture or staging. Existing account query is limited to first 100; server search/pagination deferred. No independent review yet.
- Next authorized action: Pull branch locally, run build/lint and browser regression, fix issues, then record actual evidence before review.
- Updated: 2026-11-30
