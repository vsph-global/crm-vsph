# CRM-019 — Employee invitations and access workflows

- Status: IN_REVIEW
- Feature/spec: [Creation experience](../creation-experience.md)
- Blocked by: [CRM-010](CRM-010-contact-quick-create.md) accepted foundation
- Owner/session: Creation experience implementation session
- Branch/base revision: feat/creation-experience / 8d36b7ac60bbcb355edf7417514a63510566dc67
- Risk: high

## Objective
Improve team invitation and module access interfaces with explicit permission review; retain admin boundaries.

## Required reading
- [AGENTS.md](../../AGENTS.md)
- [ENGINEERING.md](../../ENGINEERING.md)
- [STATE.md](../../STATE.md)
- [Creation experience](../creation-experience.md)
- [Integration contract](../INTEGRATION_CONTRACT.md) and [role/task workflow](../CRM_ROLE_AND_TASK_WORKFLOW.md) where applicable; trace source, call sites, controllers, and relevant existing tests before editing.

## Scope
Improve team invitation and module access interfaces with explicit permission review; retain admin boundaries.

## Out of scope
Global shell, schema/stack migration, production deployment, new dependencies, unapproved role/default changes, unrelated redesigns and duplicate detection. Preserve established contracts and accepted behaviors.

## Acceptance criteria
- [ ] Existing role and module grants, tenant membership, invitation link handling and denial behavior preserved.
- [ ] no role defaults changed silently.
- [ ] no real invitations in tests.
- [ ] Verify relevant success/failure, keyboard, responsive and restricted-role cases; record actual evidence and review.

## Verification plan
Frontend npm ci, npm run build, npm run lint (compare inherited findings), npm run lint:contact where affected, relevant Node tests and isolated Playwright browser tests using synthetic data. Backend npm test and isolated DB/negative authorization tests where risk or affected contract warrants. Inspect 360/768/1440px and reduced motion. Preserve existing API; rollback by reverting isolated slice. Independent security/authorization review required; never use live invitations/provisioning.

## Evidence and review
- Baseline/implementation revision: 8d36b7ac60bbcb355edf7417514a63510566dc67
- Checks: Isolated Node v22.16.0 helper suite 3/3 PASS. Exact reconstructed source and test files matched committed Git blobs 1a26e441b383f635e90fc80d5c9256b5dda7f9cd and 41cd3f4db1f910d2c26c5729fc3c4526be2a676c. Imported CRM_MODULES and MODULE_ACTIONS constants copied unchanged from utils/modules.js; full session/module integration not executed. No failing baseline run. GitHub DNS unavailable to local Git checkout. Full build, lint, fixture/browser, backend and independent authorization review NOT RUN.
- Acceptance evidence: Both invitation and access editors use shared expanded native dialog with explicit live permission review, preserved USER/SALES/full grants defaults, admin effective full-access explanation, draft protection and synchronous submit lock. Existing server routes, token delivery and grant serialization unchanged. Success callbacks called once; delivery warnings retained; dev-link copy failure visible. Team UI now hides access/resend for protected targets.
- Independent review: Pending.
- PR/integration evidence: Pending.

## Handoff
- Remaining work/blockers: Run isolated preview regressions and verify runtime/backend role tests. Independent authorization review required before integration.
- Next authorized action: Verify CRM-017/018/019, then platform admin slice.
- Updated: 2026-11-30

Security review scope: organization routes require authentication and tenant-admin middleware; controller enforces tenant scoped lookup, owner-only ADMIN invite/management, immutable owner role and no self-demotion/deactivation. Server is authoritative. No changes to invitation tokens, passwords, delivery, tenant or authorization code. Existing full grants default retained explicitly; least-privilege default change requires product approval. Existing admin grants are stored but effective access is full. Review existing invitation-controller edge case for owner re-invite by owner separately; no backend changes in this slice.

Opt-in Team route uses synthetic in-memory records, fake example.invalid invitation link, and explicit denial cases. Added three browser regressions and fixture unit case. These tests are not proof of real backend authorization or delivery. Existing server role/permission tests and independent security review remain required. No CRM-017/018 test output supplied; remain IN_PROGRESS.

## Maintainer verification — b565a99
User local logs: build PASS (850.99 kB chunk warning); contact/activity/template scoped lint PASS; activity 3/3, template 3/3, team 3/3, fixture 26/26; focused browser 7/8 (all CRM-017/018 five cases PASS; two CRM-019 invitation cases PASS, access reopen failed); backend roles-tasks 8/8 PASS. Team scoped lint failed react-hooks/refs in EmployeeAccessModal. Independent review and full regression pending.

## Remediation
Dirty comparison now uses a stable initial state snapshot, not ref.current during render. PATCH returns the updated employee including modules/moduleActions; merge that authoritative record into the Team list before closing, preserving fields omitted from response (e.g. pendingInvitation). Access-only changes no longer launch a redundant asynchronous list refresh that can allow an immediate reopen with stale data. Browser regression now checks failed-save draft retention and immediate reopen with saved grants, without adding sleeps or relaxing assertions. Fixture case asserts PATCH and GET agreement. New revision not yet runtime tested. Keep IN_PROGRESS until lint and browser gates pass.

## Maintainer verification — 8043ec1
Local build PASS (851.07 kB warning), team strict lint PASS, team helpers 3/3, fixture 26/26, three focused browser cases PASS (9.5s) after stopping conflicting Vite dev process. Previous backend role tests 8/8 PASS. Both prior failures resolved at focused checkpoint. Full regression and independent authorization review pending.
