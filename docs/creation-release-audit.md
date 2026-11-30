# Creation experience release preflight — 2026-11-30

## Decision: HOLD integration into main

Maintainer requested CRM-021. This is a preflight, not independent review or acceptance. The ticket remains BLOCKED on CRM-020 runtime checks, integration with current main, and independent review. The implementation session cannot certify its own independent review.

- Feature revision inspected: 9b71b9797c53841e22df2871ba47726a16b39775.
- Original fork/upstream baseline: f59a9ff5c10d73a7d230f1d9863e48e76d613a59.
- Both main refs observed: 3cc49c0521ad023ab7527ff6b73ef17f01f50433.
- Feature was 27 commits ahead of original base. Main was 3 commits ahead of original base, with overlapping changes in STATE.md, frontend/src/pages/Accounts.jsx and frontend/src/components/AccDetailView.jsx. No schema/dependency/backend production source changes in creation branch through inspected revision.
- Re-fetch both refs before integrating. Do not force-push, reset shared work, merge into main, or deploy.

## Integration decisions to verify

1. Preserve main's new Accounts discovery, filtering, actions menu, selection, export, URL navigation and permission gates. It already calls AddAccountModal; retain the new creation modal, don't replace the new page with the old feature-branch page.
2. Preserve main's account detail/context improvements and merge the creation branch's keepOpen callback (rapid contact entry) and scoped Account contacts / Account opportunities regions. Retain account ID, refresh and role checks.
3. Reconcile STATE.md, keeping both milestone histories. Preserve main's Accounts preview and session/main entrypoint additions.
4. Adapt creation tests to the current real Accounts row action menu, not the superseded direct edit button. Reconcile opt-in fixture contracts with current account query, pagination, filter-options and account context responses; test actual lists and detail paths. Extend the newer Accounts preview only with explicitly synthetic writes as necessary. Verify both preview entrypoints fail closed and never use a live API.
5. Verify concurrent upstream campaign email composer changes are preserved; no delivery changes requested. Inspect merge result for unrelated changes and run git diff --check.

## Form disposition and evidence

| Ticket | Migrated or retained | Last observed checkpoint |
| --- | --- | --- |
| CRM-010/011 | Shared native quick/expanded contact, rapid entry; retain approved detail edit | 56 browser + 60 unit/fixture at bae73e5; account integration needs recheck |
| CRM-012 | Account create/edit, address/type handling | Account checks at bae73e5; current Accounts redesign reconciliation outstanding |
| CRM-013 | Guided opportunity, account context; retain contact-scoped commercial editor | Checks at bae73e5; account integration needs recheck |
| CRM-014 | Compact project creation/edit | Focused checks at d731377 |
| CRM-015 | Instant campaign creation/edit; retain email workflow | Focused checks at d731377; full suite 61/62, original timeout then 5/5 focused rerun |
| CRM-016 | Task composer; retain work-state, reschedule and contact task editor | Build/lint, 3 helper, 25 fixture and 3 browser PASS at 7f25af8 |
| CRM-017 | Dashboard call adapted; retain contact activity, notes, meetings, follow-up, correction, email preview/attachments and campaign email | Focused checks at b565a99 |
| CRM-018 | Expanded template editor; inline profile; retain specialized dashboard date/target and task work state | Focused checks at b565a99 |
| CRM-019 | Guided invitation/access, role UI guard; retain invitation token/delivery policy | Build/lint, 3 helper, 26 fixture, 3 browser PASS at 8043ec1; backend role unit 8/8 previously |
| CRM-020 | Platform employee and organization support; retain central onboarding | Isolated helper 3/3 only; integrated runtime and security review outstanding |
| CRM-021 | Login/invitation acceptance, filters/search, existing shared Modal deliberately retained; no legacy removal authorized without proof | Source preflight only |

No standalone demo replaces live application components. Synthetic previews are not proof of backend auth, delivery or production behavior. Current fixture and browser counts must be obtained from actual test runner output; expected contact browser count 76, including parameterized tests.

## Security and correctness review findings

| Severity / disposition | Finding | Required decision |
| --- | --- | --- |
| High, inherited, release risk | tenant.controller.js createTenantUser passes supplied password to welcome-email service; create/update respond with raw Prisma user including password field | Separate security remediation: stop credential delivery in email, minimize response fields, test synthetic transport and non-disclosure. Preserve onboarding policy until approved. |
| High, inherited, release risk | campaign.controller.js create/update accepts campaign_user_fk; no explicit owner tenant-membership verification in traced code | Confirm intended ownership policy and add server-side tenant validation/negative tests before release or obtain documented risk decision. |
| Medium, inherited | email.controller.js clears existing default templates separately from creating/updating default | Review transactional/concurrency semantics separately; no silent schema/policy change. |
| High-risk review pending | Platform owner role/status controls and org owner re-invite edge case | Independent reviewer to check actual authorization policy; no new role/default policy approved. |
| Unconfirmed intermittent | Contact quick-create timeout before dialog (d731377), five focused reruns passed | Full regression and failure trace if recurrence; no increased timeout or retries. |
| Non-blocking inherited | Vite chunk warning, browser-local profile, 100-result lookup boundaries | Track separately; preserve explicit limitations. |

No production backend remediation was authorized in this release-review slice. Findings are not silently marked resolved. The release decision requires a separate reviewer and maintainer disposition. Passwords, real recipients, invitation tokens and production data must never enter test logs.

## Final verification after reconciliation

Node 22, frontend directory. Stop interactive Vite first. Use current lockfile (npm ci); install pinned Playwright only as dev runner without modifying manifests/lockfile if not installed. Commands:

    npm run build
    npm run lint:creation-release
    npm run test:creation-release
    npm run test:contact-browser
    npx playwright test --config=playwright.accounts.config.mjs
    npx eslint --max-warnings 0 src/pages/Accounts.jsx src/components/account src/dev/AccountsPreview.jsx src/dev/accountsPreviewFixtures.js src/utils/session.js src/main.jsx

Aggregate Node script covers all tests/*.test.mjs, including main's Accounts tests after integration. Full repository ESLint must be compared to the synchronized main baseline with the existing checkLintRegression.mjs script (Windows paths normalized). Do not suppress new findings. Record raw counts/exit codes.

Use existing isolated CI MySQL service for backend npm test including RUN_DB_TESTS=1, with provider secrets absent and no production DB. Never enable DB tests on a real DB. The existing auth.http.db.test.js now additionally asserts actual HTTP rejection of non-platform tenant writes, wrong-tenant user update and invalid platform-role assignment; tests not executed here. Existing invitation/email tests use synthetic data and require no real transport. Ensure database bootstrap guards and schema validation pass. Existing contact release workflow can be manually dispatched after authorization; its preexisting push triggers do not include this branch and its baseline must be adapted for creation integration. No CI dispatch performed.

Manual audit: 360/768/1440 widths, keyboard/focus restore, reduced motion, errors/busy/dirty, restricted-role entry points, detail page refresh, account context and save-and-add-another, template default/HTML/plain text, invitation receipt and support status/password fields. Review no real provisioning or email. Keep legacy Modal and auth/search forms. Capture independent review and stakeholder acceptance before merge.

Rollback: revert the feature's eventual integration commit/PR rather than reset shared main. No schema migration or dependency addition is part of creation branch. Verify previous deployment and safe smoke tests after separately authorized deployment.

## Status

Release preflight prepared on feature branch; neither integration nor full regression, independent review, PR creation, merge into main or deployment performed. GitHub connector supports source reads/writes; local Git checkout remains unavailable. Obtain current runtime evidence and reconcile main before release.

## Security remediation addendum
Maintainer reported 76 browser cases passing (revision and output not attached) and authorized remediation. Implemented credential redaction and notification-only mail, owner protection, password minimum, invitation issuer/target/role checks including legacy routes, conditional token claims, tenant-scoped campaign owner validation and atomic serialized default-template writes. No migrations or new dependencies. Existing account holder passwords are not rotated automatically; recommend reviewing and rotating previously emailed credentials via authorized support. Existing invalid campaign owners or duplicate defaults are not bulk rewritten; new writes enforce the new contract. Review outstanding historical data in a separately approved read-only audit, never run destructive repairs automatically. Actual provider-free database and HTTP regression verification, full frontend suite, main reconciliation and independent review remain required. No live email or production database access occurred.

## Synchronization with merged listing workspaces
Both main refs verified at a8ee8d477c4a05298804193b74022011f5c0fe1d. Five incoming commits include Accounts #15, campaign email #16, Opportunities #17 and Projects #18. The feature tip before integration was c8fe875c2b0335fef1cbbdc6f17ab4ee455f4796. Five overlapping paths identified by full recursive tree comparison. The new listings are retained verbatim, account detail merges both changes, and STATE retains both workstreams. Creation browser tests now operate real row action menus. Existing dedicated listing previews remain unchanged; creation previews continue using synthetic store. The prior local 277 passing tests and six intentionally skipped DB tests establish pre-merge evidence only. After integration run all four Playwright configurations, combined lint/unit suites, full lint baseline against current main and isolated DB CI. Independent review pending.

## Independent review corrective pass — 2026-11-30

Maintainer authorized REV-001 through REV-005 on the existing feature branch. Prior synchronized revision e6b0c3e: developer supplied build/lint success, frontend 146/146, browser 104/104 (76 contact, 8 account, 9 opportunity, 11 project), backend 109 pass/9 DB skip. Browser runner installation changed local dependency resolution; locked dependency audits reported inherited vulnerabilities, including one critical backend advisory. These are historical results, not evidence for this corrective pass.

- REV-001/002: serialize invitation creation/reissue/acceptance, tenant employee mutations and applicable revocation on the same tenant row; check current issuer and target under lock, revoke within the transaction, send notifications after commit. Retire superseded pending tokens for the same recipient. Reject deleted invitation targets. Central provisioning uses the same lock and preserves pending owner activation.
- REV-003: direct account creation checks first-admin ownership under the lock and rejects an inactive first administrator; concurrent direct creation and central owner selection share serialization.
- REV-004: account, opportunity and project edit payloads submit changed fields only, preserving untouched dates, nullable fields, numeric values and relationship IDs. Account address groups are sent as a complete replacement only when edited. Amount/currency remain paired. Preserve explicit zero values in account update handling.
- REV-005: dedicated creation release workflow runs aggregate frontend tests/lint, listing lint, current PR base lint comparison, four browser configurations and full isolated MySQL suite. Existing workflow infrastructure remains intact.

Evidence: Node 22.16.0 isolated tests 14/14 passed (three form helper suites and membership helper suite; all eight local source/test Git blob hashes matched revision 5bef4f4). Full runtime checkout blocked by GitHub DNS in this environment. New HTTP/DB concurrency tests authored, NOT RUN. Full build, lint, browser and isolated DB tests at the corrective revision, CI workflow execution and independent human review remain pending. No production mail/DB access, dependency or schema changes. Dependency remediation and TLS certificate verification are separate inherited risks, not fixed here. Rollback by reverting corrective commits; no destructive data repair.
