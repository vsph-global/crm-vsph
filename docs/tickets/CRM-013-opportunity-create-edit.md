# CRM-013 — Opportunity guided creation and edit

- Status: IN_REVIEW
- Feature/spec: [Creation experience](../creation-experience.md)
- Blocked by: [CRM-010](CRM-010-contact-quick-create.md) accepted contact foundation; CRM-010/011 still IN_REVIEW
- Owner/session: Creation experience implementation session
- Branch/base revision: feat/creation-experience / bc416c4076b1e65ccb4360f4b787d1736b5ba3ef
- Risk: standard

## Objective
Use a sectioned creation workspace for deal essentials, relationships, commercial details and logistics, preserving contact/account contextual paths.

## Required reading
- [AGENTS.md](../../AGENTS.md)
- [ENGINEERING.md](../../ENGINEERING.md)
- [STATE.md](../../STATE.md)
- [Creation experience](../creation-experience.md)
- [Integration contract](../INTEGRATION_CONTRACT.md) and [role/task workflow](../CRM_ROLE_AND_TASK_WORKFLOW.md) where applicable; trace source, call sites, controllers, and relevant existing tests before editing.

## Scope
Use a sectioned creation workspace for deal essentials, relationships, commercial details and logistics, preserving contact/account contextual paths.

## Out of scope
Global shell, schema/stack migration, production deployment, new dependencies, unapproved role/default changes, unrelated redesigns and duplicate detection. Preserve established contracts and accepted behaviors.

## Acceptance criteria
- [ ] Name and close date validation, existing stage/status/currency/value behavior, relationship constraints and permission checks preserved.
- [ ] optional sections not mandatory.
- [ ] linked opportunity workspace unchanged unless scoped parity verified.
- [ ] Verify relevant success/failure, keyboard, responsive and restricted-role cases; record actual evidence and review.

## Verification plan
Frontend npm ci, npm run build, npm run lint (compare inherited findings), npm run lint:contact where affected, relevant Node tests and isolated Playwright browser tests using synthetic data. Backend npm test and isolated DB/negative authorization tests where risk or affected contract warrants. Inspect 360/768/1440px and reduced motion. Preserve existing API; rollback by reverting isolated slice. 

## Evidence and review
- Baseline/implementation revision: bc416c4076b1e65ccb4360f4b787d1736b5ba3ef
- Checks: NOT RUN; helper and browser coverage to be verified locally. CRM-012 acceptance given to continue, but no runtime logs supplied; remains IN_PROGRESS.
- Acceptance evidence: source checkpoint for shared native dialog with section jump navigation, live deal summary, all existing payload fields, independent relationship lookup failures and exact IDs, server-aligned required owner/name/date and amount/currency checks. Contact-specific linked opportunity editor unchanged; existing server permission and tenant checks unchanged. New header CREATE permission guard. Campaign lookup now loads available records instead of permanently empty list. No artificial defaults on edit for null stage/type.
- Independent review: Pending.
- PR/integration evidence: Pending.

## Handoff
- Remaining work/blockers: Complete synthetic preview coverage and run build/lint/unit/browser checks. Verify account-linked flow and independent review; CRM-012 runtime gates remain open.
- Next authorized action: Verify CRM-012 and CRM-013 before subsequent module migration.
- Updated: 2026-11-30

Opt-in development opportunity list/account-context previews and unit/browser cases added. Browser cases exercise failed save, edit, account prefill/refresh, view-only access, navigation and mobile draft handling; no production access. All new tests remain unexecuted. No full repo runtime checkout available in current session. Existing 100-record relationship limit retained.

## Maintainer verification — bae73e5
User supplied local PowerShell output: build PASS (846.05 kB chunk warning), lint:contact, lint:account-creation, lint:opportunity-creation PASS; workspace 32/32, account 3/3, opportunity 3/3, fixture 22/22, full browser 56/56 PASS (3.9m). User reports visual/manual testing fine and authorizes next slice. Independent review and integration remain pending; synthetic preview is not production verification.
