# CRM-011 — Expanded contact workspace and rapid repeat entry

- Status: IN_REVIEW
- Feature/spec: [Creation experience](../creation-experience.md)
- Blocked by: [CRM-010](CRM-010-contact-quick-create.md) maintainer accepted automated checkpoint at ba81053; remaining review/account-linked check tracked in CRM-010
- Owner/session: Creation experience implementation session
- Branch/base revision: feat/creation-experience / ba81053a5218d6368de1a5bbb2bbf57b7e2ab04f
- Risk: standard

## Objective
Refine expanded contact workspace into navigable groups, add live summary and save-and-add-another using the same validated draft.

## Required reading
- [AGENTS.md](../../AGENTS.md)
- [ENGINEERING.md](../../ENGINEERING.md)
- [STATE.md](../../STATE.md)
- [Creation experience](../creation-experience.md)
- [Integration contract](../INTEGRATION_CONTRACT.md) and [role/task workflow](../CRM_ROLE_AND_TASK_WORKFLOW.md) where applicable; trace source, call sites, controllers, and relevant existing tests before editing.

## Scope
Refine expanded contact workspace into navigable groups, add live summary and save-and-add-another using the same validated draft.

## Out of scope
Global shell, schema/stack migration, production deployment, new dependencies, unapproved role/default changes, unrelated redesigns and duplicate detection. Preserve established contracts and accepted behaviors.

## Acceptance criteria
- [x] Section navigation and field errors remain discoverable.
- [ ] all legacy fields round-trip.
- [x] quick/expanded mode preserves values and prefills.
- [x] repeat entry resets only after successful POST.
- [ ] focus restoration and reduced-motion behavior verified.
- [ ] Verify relevant success/failure, keyboard, responsive and restricted-role cases; record actual evidence and review.

## Verification plan
Frontend npm ci, npm run build, npm run lint (compare inherited findings), npm run lint:contact where affected, relevant Node tests and isolated Playwright browser tests using synthetic data. Backend npm test and isolated DB/negative authorization tests where risk or affected contract warrants. Inspect 360/768/1440px and reduced motion. Preserve existing API; rollback by reverting isolated slice. 

## Evidence and review
- Baseline/implementation revision: ba81053a5218d6368de1a5bbb2bbf57b7e2ab04f
- Checks: Isolated Node 22.16.0 summary/reset tests: RED 0/3 against previous helper (missing functions), GREEN 3/3 with new helper; local reconstructed source only. Full app build, scoped lint and Playwright NOT RUN in current container (git ls-remote DNS failure).
- Acceptance evidence: Implementation checkpoint: create-only advanced section jump navigation, draft summary, reset on confirmed POST, account refresh callback accepts keepOpen, new browser cases authored. Existing edit DOM and payload contract retained; runtime verification pending.
- Independent review: Pending.
- PR/integration evidence: Pending.

## Handoff
- Remaining work/blockers: Execute full application checks on updated branch, verify responsive layout and repeat entry from contact list and account context, resolve any failures, obtain visual acceptance and independent review.
- Next authorized action: Pull branch, execute verification gates, then review before advancing to account creation.
- Updated: 2026-11-30

Follow-up: helper/test blob SHA matches isolated tested source (`310d8a10e72006f4a9851d009eb2659d4321c330`, `755cc2064fc87b8833471ad1e27205d2de2fe25c`). Development-only account context now exercises the real Accounts and AccountDetailView components with synthetic linked contacts; added fixture unit and browser regression for rapid entry from account. Fresh integrated execution remains pending.

## Maintainer local verification — 2a8db89
User-supplied PowerShell log: build PASS (856.68 kB chunk warning), strict contact lint PASS, workspace 32/32 PASS, preview fixture 20/20 PASS, browser 49/50 (3.6m). Advanced navigation/live preview and list repeat entry passed. Account-context test failed at final unscoped `getByText` strict-mode assertion; both main list and sidebar matched `Context One`. Added a named region to the existing account contacts tab and scoped exact-one visible assertions for each new contact. No save logic change. Corrected browser test NOT RUN; rerun required. CRM-011 remains IN_PROGRESS pending focused rerun and review; no release approval implied.

Maintainer focused rerun at `30b3bc5`: `npx playwright test --config=playwright.config.mjs --grep "account detail rapid entry"` 1/1 PASS (4.9s). This resolves the sole reported failure from the prior 49/50 browser run; 50/50 across initial run and focused rerun, not a fresh full-suite pass. Source accepted for next slice; final review and integrated rerun remain pending.

## Maintainer verification — bae73e5
User supplied local PowerShell output: build PASS (846.05 kB chunk warning), lint:contact, lint:account-creation, lint:opportunity-creation PASS; workspace 32/32, account 3/3, opportunity 3/3, fixture 22/22, full browser 56/56 PASS (3.9m). User reports visual/manual testing fine and authorizes next slice. Independent review and integration remain pending; synthetic preview is not production verification.
