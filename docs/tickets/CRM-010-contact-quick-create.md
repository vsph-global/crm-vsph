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
- Checks: NOT RUN; container git ls-remote failed DNS resolution. Browser regression authored against existing synthetic preview; red/green runtime not executable in this checkout.
- Acceptance evidence: Source implementation checkpoint: creation-only native side panel and quick/expanded view reuse existing ContactForm state and submit path; new browser cases authored. Runtime acceptance, all entry-point audit and validation parity still pending.
- Independent review: Pending.
- PR/integration evidence: Pending.

## Handoff
- Remaining work/blockers: Complete and verify first slice; full runtime checkout unavailable. Inspect expanded-mode keyboard focus/validation and account-linked entry; add failed-save and restricted-role coverage.
- Next authorized action: Pull branch locally, run build/lint and browser regression, fix issues, then record actual evidence before review.
- Updated: 2026-11-30
