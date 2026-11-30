# CRM-021 — Cross-CRM data-entry release verification

- Status: BLOCKED
- Feature/spec: [Creation experience](../creation-experience.md)
- Blocked by: [CRM-010](CRM-010-contact-quick-create.md) DONE/accepted, [CRM-011](CRM-011-contact-advanced-create.md) DONE/accepted, [CRM-012](CRM-012-account-create-edit.md) DONE/accepted, [CRM-013](CRM-013-opportunity-create-edit.md) DONE/accepted, [CRM-014](CRM-014-project-create-edit.md) DONE/accepted, [CRM-015](CRM-015-campaign-create-edit.md) DONE/accepted, [CRM-016](CRM-016-task-create-edit.md) DONE/accepted, [CRM-017](CRM-017-activity-data-entry.md) DONE/accepted, [CRM-018](CRM-018-template-profile-data-entry.md) DONE/accepted, [CRM-019](CRM-019-employee-invitation-access.md) DONE/accepted, [CRM-020](CRM-020-platform-admin-forms.md) DONE/accepted
- Owner/session: Release preflight by implementation session; independent reviewer unassigned
- Branch/base revision: feat/creation-experience / 9b71b9797c53841e22df2871ba47726a16b39775
- Risk: standard

## Objective
Verify all inventoried entry points, remove unused legacy primitives only if proven safe, and document intentionally retained forms.

## Required reading
- [AGENTS.md](../../AGENTS.md)
- [ENGINEERING.md](../../ENGINEERING.md)
- [STATE.md](../../STATE.md)
- [Creation experience](../creation-experience.md)
- [Integration contract](../INTEGRATION_CONTRACT.md) and [role/task workflow](../CRM_ROLE_AND_TASK_WORKFLOW.md) where applicable; trace source, call sites, controllers, and relevant existing tests before editing.

## Scope
Verify all inventoried entry points, remove unused legacy primitives only if proven safe, and document intentionally retained forms.

## Out of scope
Global shell, schema/stack migration, production deployment, new dependencies, unapproved role/default changes, unrelated redesigns and duplicate detection. Preserve established contracts and accepted behaviors.

## Acceptance criteria
- [ ] Every inventory entry has migrate/retain evidence.
- [ ] build, scoped lint, inherited lint comparison, applicable backend and browser checks pass.
- [ ] 360/768/1440 viewport, keyboard, reduced motion, errors, restricted roles and rollback covered.
- [ ] independent review and stakeholder acceptance recorded.
- [ ] Verify relevant success/failure, keyboard, responsive and restricted-role cases; record actual evidence and review.

## Verification plan
Frontend npm ci, npm run build, npm run lint (compare inherited findings), npm run lint:contact where affected, relevant Node tests and isolated Playwright browser tests using synthetic data. Backend npm test and isolated DB/negative authorization tests where risk or affected contract warrants. Inspect 360/768/1440px and reduced motion. Preserve existing API; rollback by reverting isolated slice. 

## Evidence and review
- Baseline/implementation revision: 9b71b9797c53841e22df2871ba47726a16b39775 (pre-integration audit)
- Checks: Remote branch/base and overlap verified; current full runtime checks NOT RUN. CRM-010–019 focused evidence recorded in their tickets; CRM-020 integrated checks not supplied.
- Acceptance evidence: [Release preflight and integration checklist](../creation-release-audit.md); aggregate scripts and additional isolated HTTP denial assertions authored. No acceptance boxes closed without integrated evidence.
- Independent review: Pending.
- PR/integration evidence: Pending.

## Handoff
- Remaining work/blockers: Main advanced; reconcile Accounts overlap on feature branch, verify both browser suites and scoped/global lint, complete isolated backend suite and independent review, resolve or explicitly accept inherited security findings.
- Next authorized action: Maintainer to authorize/perform feature-branch integration and collect verification evidence. No PR/merge into main/deployment authorized.
- Updated: 2026-11-30

## Authorized security remediation (2026-11-30)
Maintainer reports 76 contact browser cases passing (verbal report, no raw output/current revision supplied) and explicitly authorizes fixing findings. Credential notification no longer sends passwords; platform user create/update explicitly select safe fields; credential errors no longer echo database details. Direct support passwords use existing 8-character invitation minimum. Owner demotion/deactivation/deletion prohibited; tenant employee invitations cannot replace credentials or re-invite owner; legacy invitation routes enforce tenant admin and role/target constraints; acceptance checks matching role and atomically claims pending token. Pending central owner activation preserved. UI communicates changed direct notification and locks owner fields. Existing platform password-reset capability remains for authorized support; direct manual password must use an approved secure channel. Added pure and mock-transport regressions; runtime/DB checks pending.

Campaign create and update validate related user in actual campaign tenant (including platform actor), preserving optional/unassigned owner. Template create/update now serialize on tenant row inside a transaction and roll back clearing previous default on write failure. Added pure mocked transaction/ownership tests and actual isolated HTTP denial assertions; DB tests remain pending. No schema or dependency changes.

Additional boundary checks: invitation acceptance rechecks issuing administrator's current authority (central provision path unchanged), conditional credential write and conditional reissue prevent stale tokens overwriting a newer state. Revoked/accepted tokens cannot be reissued; formerly issued tokens whose issuer cannot be verified must be replaced by an authorized admin. Real HTTP positive/negative campaign and direct employee create assertions (provider fetch mocked), and isolated database template concurrent/default rollback test added. These DB tests are NOT RUN. Pure campaign and template suites executed in Node 22.16.0, 5/5 PASS, with all four file blob hashes matching ea4ecd3. GitHub DNS still unavailable for full checkout. Employee mock mail/unit and all integrated checks pending.

Final self-review tightened the direct-create HTTP test so transport assertions run outside the controller's caught delivery failure and guarded organization re-invite against stale credential/role/owner changes. No integrated check claimed.

## Current main integration — 2026-11-30
Maintainer authorized synchronization. Fork and official main equal at a8ee8d477c4a05298804193b74022011f5c0fe1d; prior feature c8fe875c2b0335fef1cbbdc6f17ab4ee455f4796 was 32 ahead/5 behind from f59a9ff5c10d73a7d230f1d9863e48e76d613a59. Source merge preserves all upstream-only blobs, takes upstream Accounts/Opportunities/Projects list implementations (already mount the creation modals and gate writes), merges account detail rapid-entry callback and semantic regions, combines state ledger, updates browser selectors to action menus and strengthens view-only assertions. Main and feature history both retained via two-parent merge. User local output at c8fe875: build PASS, ten scoped lint gates PASS, frontend 115/115, browser 76/76, backend 86 pass/6 skip (RUN_DB_TESTS=0). Total 277 pass/0 fail. New merged tree runtime NOT RUN; combined four browser suites and DB tests required. No main writes, force push, PR or deployment.

## Independent review corrective pass — 2026-11-30

Maintainer authorized REV-001 through REV-005 on the existing feature branch. Prior synchronized revision e6b0c3e: developer supplied build/lint success, frontend 146/146, browser 104/104 (76 contact, 8 account, 9 opportunity, 11 project), backend 109 pass/9 DB skip. Browser runner installation changed local dependency resolution; locked dependency audits reported inherited vulnerabilities, including one critical backend advisory. These are historical results, not evidence for this corrective pass.

- REV-001/002: serialize invitation creation/reissue/acceptance, tenant employee mutations and applicable revocation on the same tenant row; check current issuer and target under lock, revoke within the transaction, send notifications after commit. Retire superseded pending tokens for the same recipient. Reject deleted invitation targets. Central provisioning uses the same lock and preserves pending owner activation.
- REV-003: direct account creation checks first-admin ownership under the lock and rejects an inactive first administrator; concurrent direct creation and central owner selection share serialization.
- REV-004: account, opportunity and project edit payloads submit changed fields only, preserving untouched dates, nullable fields, numeric values and relationship IDs. Account address groups are sent as a complete replacement only when edited. Amount/currency remain paired. Preserve explicit zero values in account update handling.
- REV-005: dedicated creation release workflow runs aggregate frontend tests/lint, listing lint, current PR base lint comparison, four browser configurations and full isolated MySQL suite. Existing workflow infrastructure remains intact.

Evidence: Node 22.16.0 isolated tests 14/14 passed (three form helper suites and membership helper suite; all eight local source/test Git blob hashes matched revision 5bef4f4). Full runtime checkout blocked by GitHub DNS in this environment. New HTTP/DB concurrency tests authored, NOT RUN. Full build, lint, browser and isolated DB tests at the corrective revision, CI workflow execution and independent human review remain pending. No production mail/DB access, dependency or schema changes. Dependency remediation and TLS certificate verification are separate inherited risks, not fixed here. Rollback by reverting corrective commits; no destructive data repair.
