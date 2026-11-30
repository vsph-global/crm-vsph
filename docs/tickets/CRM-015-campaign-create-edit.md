# CRM-015 — Campaign instant creation

- Status: IN_REVIEW
- Feature/spec: [Creation experience](../creation-experience.md)
- Blocked by: [CRM-010](CRM-010-contact-quick-create.md) accepted contact foundation; independent review pending
- Owner/session: Creation experience implementation session
- Branch/base revision: feat/creation-experience / e37cb10f75bab0ec4e7ce5e836f385ea6909f1cd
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
- Baseline/implementation revision: e37cb10f75bab0ec4e7ce5e836f385ea6909f1cd
- Checks: Isolated Node 22.16.0 helper tests RED 0/3 against deliberate stubs, GREEN 3/3 against implemented helper. Blob hashes a1207b706cc2d238d6346687b4419bb41b8b4de1 and b31cdacb0e09fa3e13157e75dd0e66e5bd0565af. Build/lint/full fixture/browser NOT RUN (git ls-remote DNS failure).
- Acceptance evidence: Instant centered variant of native creation dialog; required trimmed name and 191-character limit, new default owner and preserved existing or unassigned owner, existing owner lookup/retry, exact owner ID, draft confirmation, busy lock, errors and list refresh. Existing campaign header now respects CREATE. Backend untouched; existing detail edit callback retained. Email composer/history/routes unchanged. Synthetic campaign preview opt-in only.
- Independent review: Pending.
- PR/integration evidence: Pending.

## Handoff
- Remaining work/blockers: Verify CRM-014 and CRM-015 locally, including campaign detail edit entry and integrated regression. Existing campaign controller does not explicitly validate owner tenant membership; record for separate security review, not modified in this UI slice.
- Next authorized action: Run project and campaign gates, then continue to CRM-016.
- Updated: 2026-11-30

## Maintainer verification — d731377
User local output: build PASS (846.26 kB warning), project/campaign scoped lint PASS, project 3/3, campaign 3/3, fixture 24/24 PASS. Full browser 61/62; all six project/campaign cases PASS. Contact quick-create case timed out before opening dialog; focused repeat 5/5 PASS, original trace cleared by rerun. Root cause unconfirmed; full regression required at release. Independent review pending.
