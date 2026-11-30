# CRM-012 — Company/account creation and edit

- Status: IN_REVIEW
- Feature/spec: [Creation experience](../creation-experience.md)
- Blocked by: [CRM-010](CRM-010-contact-quick-create.md) accepted foundation; CRM-010/011 remain IN_REVIEW
- Owner/session: Creation experience implementation session
- Branch/base revision: feat/creation-experience / 30b3bc5b478a4c07a1d052814f097b5147b3f16c
- Risk: standard

## Objective
Migrate account creation and ordinary editing to progressive panel with company essentials, optional addresses and existing address-copy behavior.

## Required reading
- [AGENTS.md](../../AGENTS.md)
- [ENGINEERING.md](../../ENGINEERING.md)
- [STATE.md](../../STATE.md)
- [Creation experience](../creation-experience.md)
- [Integration contract](../INTEGRATION_CONTRACT.md) and [role/task workflow](../CRM_ROLE_AND_TASK_WORKFLOW.md) where applicable; trace source, call sites, controllers, and relevant existing tests before editing.

## Scope
Migrate account creation and ordinary editing to progressive panel with company essentials, optional addresses and existing address-copy behavior.

## Out of scope
Global shell, schema/stack migration, production deployment, new dependencies, unapproved role/default changes, unrelated redesigns and duplicate detection. Preserve established contracts and accepted behaviors.

## Acceptance criteria
- [ ] Preserve account type requirements, industry, owner, address data and validation.
- [ ] edit and create refresh correctly.
- [ ] existing related entry points and failed saves tested.
- [ ] Verify relevant success/failure, keyboard, responsive and restricted-role cases; record actual evidence and review.

## Verification plan
Frontend npm ci, npm run build, npm run lint (compare inherited findings), npm run lint:contact where affected, relevant Node tests and isolated Playwright browser tests using synthetic data. Backend npm test and isolated DB/negative authorization tests where risk or affected contract warrants. Inspect 360/768/1440px and reduced motion. Preserve existing API; rollback by reverting isolated slice. 

## Evidence and review
- Baseline/implementation revision: 30b3bc5b478a4c07a1d052814f097b5147b3f16c
- Checks: NOT RUN for CRM-012. Unit and browser regressions authored; execution pending.
- Acceptance evidence: Account panel source checkpoint. Existing API allows optional account type (normalizeAccountType, nullable schema), existing phone rule retained. Existing form had no address-copy action despite ticket wording; added explicit one-way copy with overwrite confirmation. Edit now omits owner field rather than silently replacing recorded owner with signed-in user (documented correction); create retains signed-in owner. Account header now honors existing CREATE permission gate. Backend unchanged.
- Independent review: Pending.
- PR/integration evidence: Pending.

## Handoff
- Remaining work/blockers: Run focused account unit/browser checks, integrated suite and visual review. Confirm owner preservation and address round-trip.
- Next authorized action: Verify account creation and edit before next migration.
- Updated: 2026-11-30

Development-only account CRUD fixture is opt-in via `creationContext=accounts` and does not alter live routes. Authored browser coverage for create/edit, address copy, failed save, view-only and mobile dismissal; added fixture unit regression. Existing account type normalization does not support clearing an assigned type, so edit does not offer that unsupported operation. Full runtime execution pending; no backend changes.

Maintainer requested proceeding to the next slice. No new runtime output supplied; this is direction to continue, not a passing test result. Keep IN_PROGRESS and verify together with CRM-013.

## Maintainer verification — bae73e5
User supplied local PowerShell output: build PASS (846.05 kB chunk warning), lint:contact, lint:account-creation, lint:opportunity-creation PASS; workspace 32/32, account 3/3, opportunity 3/3, fixture 22/22, full browser 56/56 PASS (3.9m). User reports visual/manual testing fine and authorizes next slice. Independent review and integration remain pending; synthetic preview is not production verification.
