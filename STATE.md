# VSPH CRM — current engineering state

Last updated: 2026-12-29

## CRM portal sign-in integration (approved 2026-12-30)

[CRM-075](docs/tickets/CRM-075-portal-sso.md) — IN_REVIEW, isolated review branch feat/crm-portal-sso from official main 0d316b56. [Contract and fixture setup](docs/PORTAL_SSO_CONTRACT.md). Additive code/PKCE/explicit product mapping; native authorization retained. Focused tests, Vite build actual isolated CRM MariaDB route test and full real broker/CRM Chromium flow pass across separate local DBs; independent real two-DB HTTP QA passed; hosted branch verification and maintainer review pending. No provisioning or production activation. Legacy CRM sign-in remains operational.

## CRM path-prefix readiness (approved 2026-12-29)

Branch `feat/crm-path-prefix` from synchronized main `7f2643a9ae226830926ef6859f2b13855966c741`. [CRM-074](docs/tickets/CRM-074-crm-path-prefix.md) — IN_REVIEW; [rollout and compatibility contract](docs/crm-path-migration.md). Root plus /crm production build, API prefix, invitation/welcome link and CORS config, explicit CRM logout storage. Verified: Node 22 locked dependencies, 155 backend passes / 13 DB skips, 212 frontend passes, no new lint findings, 15 existing login + 5 dual-build browser cases, Prisma generate/validate and separate reviewer approvals. Separate authorized /crm edge pilot active: [deployed Worker source, verified HTTP and rollback](deploy/crm-prefix/README.md). Legacy Pages/DNS and upstream backend unchanged; 21 read-only HTTP checks passed. Follow-up candidate: seven local edge regression suites pass for legacy UI read redirects and exact-root temporary coming-soon page; route/version deployment separately verified when activated. Protected origins, full portal/LMS, authenticated and real DB acceptance remain separate release gates. No PR or upstream/main changes.

## Team workspace redesign (approved 2026-12-03)

Branch `feat/team-workspace-redesign`, base `c1ba89e410441495523825d1004b58c6cd645aa7`. [Specification](docs/team-workspace-redesign.md) · [DEV preview](docs/team-workspace-preview.md). Connector-only; local GitHub DNS unavailable. CRM-067 corrective CI 47153734520 SUCCESS at 62e2db9; maintainer authorized CRM-068. CRM-068 CI 47157458378 SUCCESS at 0d3ad02; maintainer authorized CRM-069. CRM-069 CI 47162119365 SUCCESS at 24d920f; maintainer authorized CRM-070. CRM-070 corrective CI 47175183990 SUCCESS at 7356bc5; maintainer authorized CRM-071. CRM-071 corrective CI 47181858392 SUCCESS at 6edfa07; maintainer authorized CRM-072. CRM-072 CI 47185095359 SUCCESS at 5d2d3d8; inspected 32 screenshots; maintainer authorized CRM-073. CRM-073 scope/security self-review completed; narrow Work scroll cue and regression test submitted for final CI; separate reviewer and maintainer visual acceptance pending; no PR, merge or deployment.

- [CRM-067](docs/tickets/CRM-067-team-workspace-directory.md): IN_REVIEW — corrective CI SUCCESS, independent/visual review pending · Flat Team workspace and member directory
- [CRM-068](docs/tickets/CRM-068-team-directory-discovery.md): IN_REVIEW — CI SUCCESS, independent/visual review pending · Searchable member directory and responsive tables
- [CRM-069](docs/tickets/CRM-069-team-member-lifecycle.md): IN_REVIEW — CI SUCCESS, independent/visual review pending · Permission-aware employee lifecycle management
- [CRM-070](docs/tickets/CRM-070-team-invitation-access.md): IN_REVIEW — corrective CI SUCCESS, independent/visual review pending · Invitation and module access experience
- [CRM-071](docs/tickets/CRM-071-team-work-progress.md): IN_REVIEW — corrective CI SUCCESS, independent review pending · Organization work progress workspace
- [CRM-072](docs/tickets/CRM-072-team-integrated-verification.md): IN_REVIEW — CI SUCCESS, 32 screenshots inspected; manual acceptance pending · Integrated responsive, motion and accessibility verification
- [CRM-073](docs/tickets/CRM-073-team-release-review.md): IN_PROGRESS — final CI pending, separate reviewer and maintainer acceptance pending · Independent review and release readiness

## Email Template Studio redesign (approved 2026-12-03)

Branch `feat/email-templates-redesign`; base `cdbaca158ff28deaaf966a86395e29d501f4a55d`. [Spec](docs/email-templates-redesign.md). CRM-054–058 reserved by parallel unified record detail milestone; allocated CRM-059–066. Connector-only (local GitHub DNS blocked). Upstream main integration authorized and performed on the feature branch only; no PR, merge into main or deployment.

- [CRM-059](docs/tickets/CRM-059-email-template-library.md): IN_REVIEW — CI 47073458639 SUCCESS at ebafdcc; visual/independent review pending · Flat template library and DEV preview
- [CRM-060](docs/tickets/CRM-060-email-template-preview.md): IN_REVIEW — CI 47075352547 SUCCESS at 647e3d4; visual/independent review pending · Interactive recipient preview
- [CRM-061](docs/tickets/CRM-061-email-template-studio.md): IN_REVIEW — CI 47080874675 SUCCESS at 8a482fc; visual/independent review pending · Template studio and personalization
- [CRM-062](docs/tickets/CRM-062-email-template-drafts.md): IN_REVIEW — CI 47087139482 SUCCESS at 815ec80; visual/independent review pending · Draft lifecycle and delivery protection
- [CRM-063](docs/tickets/CRM-063-email-template-organization.md): IN_REVIEW — CI 47088963463 SUCCESS at ac006ac; visual/independent review pending · Template organization and reuse
- [CRM-064](docs/tickets/CRM-064-html-email-redesign.md): IN_REVIEW — CI 47100929367 SUCCESS at a83dd22; visual/independent review pending · Professional HTML email redesign
- [CRM-065](docs/tickets/CRM-065-visual-email-editor.md): IN_REVIEW — CI 47129087861 SUCCESS at 0bd322e; visual/independent review pending · Controlled visual editor and safe upgrades
- [CRM-066](docs/tickets/CRM-066-email-template-release-review.md): IN_REVIEW — CI 47132536900 SUCCESS at 0fc11ec (468 tests); merged upstream main 89aea60 into feature branch; integrated CI, screenshot inspection and independent review pending · Integrated QA and release review

## Unified record detail redesign (approved 2026-12-03)

Branch `feat/unified-record-detail-redesign`; fork and upstream main match at `cdbaca158ff28deaaf966a86395e29d501f4a55d`. [Specification](docs/record-detail-redesign.md). Local GitHub DNS blocked; connector-only. No PR, merge or deployment authorized.

- [CRM-054](docs/tickets/CRM-054-opportunity-detail-layout.md): IN_REVIEW — CI 47052108692 SUCCESS at 3be4334 (333 passing tests); final review pending
- [CRM-055](docs/tickets/CRM-055-project-detail-layout.md): IN_REVIEW — CI 47058306460 SUCCESS at bf10af3 (364 passing tests); final review pending
- [CRM-056](docs/tickets/CRM-056-campaign-detail-layout.md): IN_REVIEW — CI 47065967173 SUCCESS at 8026ee9 (405 passing tests); final review pending
- [CRM-057](docs/tickets/CRM-057-record-detail-verification.md): IN_REVIEW — CI 47068948695 SUCCESS at 2a97f7a (452 passing tests); 15 screenshots inspected; maintainer and independent review pending
- [CRM-058](docs/tickets/CRM-058-record-detail-release-review.md): IN_REVIEW — [release audit](docs/record-detail-release-audit.md) recorded; final CI 47073707386 failed inherited invitation deadlock; backend correction CI 47075735788 SUCCESS at 9dc8122 (455 tests); local 441 checks passed (13 DB cases intentionally skipped); fresh self-review corrections and CI pending; separate reviewer and maintainer visual acceptance pending

## Contact detail redesign (approved 2026-12-02)

Branch `feat/contact-detail-redesign`, base `e0db406`. [Spec](docs/contact-detail-redesign.md) · [Preview](docs/contact-detail-preview.md).

- [CRM-051](docs/tickets/CRM-051-contact-detail-layout.md): IN_REVIEW — implementation and automated gates passed; visual/independent review pending.
- [CRM-052](docs/tickets/CRM-052-contact-detail-verification.md): IN_REVIEW — CI [46881377980](https://github.com/ThunderKhan/crm-vsph/actions/runs/46881377980) SUCCESS at 6710f87 (305 tests); maintainer authorized CRM-053.
- [CRM-053](docs/tickets/CRM-053-contact-detail-release-review.md): IN_PROGRESS — [integrated release audit](docs/contact-detail-release-audit.md) recorded; explicit production preview marker check added; fresh CI, visual acceptance and separate review pending.

No PR, merge or deployment.

## Account Detail visibility hotfix (2026-12-02)

Branch `fix/account-detail-cosmetic-filter`, base `db06318`; production report after [PR #23](https://github.com/vsph-global/crm-vsph/pull/23). DOM diagnostics show `.ad-content` has computed display none and zero dimensions; likely browser cosmetic filter collision. Renamed account-only selectors and added simulated filter regression. CI pending; confirm with Brave Shields enabled after authorized release. No backend changes.

## Account Detail flat interface follow-up (integrated via PR #23)

Branch `fix/flat-account-detail`, base `c574a8f`; original flat milestone squash-merged via [PR #22](https://github.com/vsph-global/crm-vsph/pull/22). [Account Detail preview and acceptance checklist](docs/accounts-list-preview.md#flat-account-detail-follow-up). Focused follow-up: reuse exact canvas, remove enclosing account detail cards, preserve related tabs and actions. Source and responsive/permission regression assertions authored; CI and visual review pending. Existing release-review and security limitations of prior milestone are not waived. No merge/deployment authorized.

## Flat interface redesign (approved 2026-12-02; integrated via PR #22)

Branch `feat/flat-interface-redesign`, base `15fbb1e`. [Specification](docs/flat-interface-redesign.md).

| Ticket | Status | Next action |
| --- | --- | --- |
| [CRM-044](docs/tickets/CRM-044-flat-dashboard.md) | IN_REVIEW | Maintainer visual acceptance; CI SUCCESS; release review pending |
| [CRM-045](docs/tickets/CRM-045-flat-contact-detail.md) | IN_REVIEW | Maintainer visual acceptance; CI SUCCESS; release review pending |
| [CRM-046](docs/tickets/CRM-046-flat-responsive-qa.md) | IN_REVIEW | Responsive and keyboard CI SUCCESS; independent review pending |
| [CRM-047](docs/tickets/CRM-047-flat-release-review.md) | IN_REVIEW | Final [release audit](docs/flat-interface-release-audit.md) refreshed; visual/independent approval pending |

Fork/upstream main match; CRM-043 remains reserved. Local GitHub DNS blocked; connector-only implementation. Exact sampled canvas token #F8FAFC; source diff checked; maintainer accepted both previews on 2026-12-02. CI [46834269805](https://github.com/ThunderKhan/crm-vsph/actions/runs/46834269805) SUCCESS on 6c01461 (frontend and backend); responsive and keyboard gates satisfied. Integrated source audit complete. Separate reviewer unavailable; release review and integration pending. Documentation-only handoff; check fresh branch CI before release. No production changes.

### Dashboard enhancement (approved 2026-12-02)

Same milestone/branch; [approved scope](docs/dashboard-enhancement.md). All enhancement automated gates satisfied; final review checkpoint.

| Ticket | Status | Next action |
| --- | --- | --- |
| [CRM-048](docs/tickets/CRM-048-dashboard-performance-explorer.md) | IN_REVIEW | CI SUCCESS at a979b06; visual/independent review pending |
| [CRM-049](docs/tickets/CRM-049-dashboard-action-first-work.md) | IN_REVIEW | CI SUCCESS at f81d588; visual/independent review pending |
| [CRM-050](docs/tickets/CRM-050-dashboard-pipeline-deadlines.md) | IN_REVIEW | CI SUCCESS at cc96416; visual/independent review pending |

CRM-048 CI [46837376338](https://github.com/ThunderKhan/crm-vsph/actions/runs/46837376338), CRM-049 CI [46841581412](https://github.com/ThunderKhan/crm-vsph/actions/runs/46841581412), and final enhanced application CI [46844057516](https://github.com/ThunderKhan/crm-vsph/actions/runs/46844057516) at cc96416 all SUCCESS. Final source audit refreshed; no new implementation tickets. Enhanced dashboard visual acceptance, separate reviewer approval and latest docs-only head CI remain outstanding. Local runtime unavailable; no PR/merge/deployment.

Read [AGENTS.md](AGENTS.md) for standing rules, [ENGINEERING.md](ENGINEERING.md) for verification gates, and [ticket workflow](docs/tickets/README.md) for lifecycle and handoff conventions. This file is a short index of current work, not a product spec or substitute for Git, tickets, or test evidence.

## Tasks workspace redesign (approved 2026-12-01)

Branch `feat/tasks-redesign`. [Specification](docs/tasks-redesign.md). CRM-043 calendar deferred.

| Ticket | Status | Next action |
| --- | --- | --- |
| [CRM-039](docs/tickets/CRM-039-tasks-daily-workspace.md) | IN_REVIEW | Maintainer accepted; green CI prerequisite satisfied; independent release review pending |
| [CRM-040](docs/tickets/CRM-040-tasks-visual-workflow.md) | IN_REVIEW | Maintainer accepted; CI and visual/local checks green; independent release review pending |
| [CRM-041](docs/tickets/CRM-041-tasks-templates-targets.md) | IN_REVIEW | CI and populated migration passed; progression authorized; local/visual review pending |
| [CRM-042](docs/tickets/CRM-042-tasks-manager-workspace.md) | IN_REVIEW | Feature CI passed; integrated CI and release review pending |

CRM-039 accepted; final CI [46597539273](https://github.com/ThunderKhan/crm-vsph/actions/runs/46597539273) passed both jobs at 2b93ecc. Maintainer authorized CRM-040. CRM-040 accepted: CI 46600297392 SUCCESS, local checks and visual audit green (maintainer). CRM-041 CI 46603852507 SUCCESS (129 backend, 10 Tasks browser; populated migration preserved); maintainer authorized CRM-042. CRM-042 source checkpoints 19e3560 and de17ab5, regression tests passed after pagination correction. No merge, deployment, or CRM-043 work. Local checkout previously blocked by DNS; independent review and actual rendered visual review outstanding. Upstream Campaigns merge reconciled in the feature branch; integrated CI pending.

CRM-042 CI 46607018363 frontend PASS; backend failed at workload HTTP test line 125 because test URL supplied duplicate limit keys. Corrected request construction and added explicit duplicate-key regression; strict API unchanged. Corrective CI [46610327024](https://github.com/ThunderKhan/crm-vsph/actions/runs/46610327024) SUCCESS on 0216c1b: 131/131 backend, 160/160 frontend, 14/14 Tasks browser, 104 related browser tests. Integrated CI pending.

## Campaigns listing redesign (approved 2026-12-01)

Branch `feat/campaigns-redesign` from synchronized main `dfa9e1fd10198f8c66944957721c22fb028d61aa`. [Specification](docs/campaigns-list-redesign.md); [preview](docs/campaigns-list-preview.md).

| Ticket | Status | Next action |
| --- | --- | --- |
| [CRM-034](docs/tickets/CRM-034-campaigns-workspace-foundation.md) | IN_REVIEW | Remediation CI SUCCESS; user preview accepted |
| [CRM-035](docs/tickets/CRM-035-campaigns-discovery.md) | IN_REVIEW | Combined CI SUCCESS; user authorized progression |
| [CRM-036](docs/tickets/CRM-036-campaigns-relationship-context.md) | IN_REVIEW | Combined CI SUCCESS; user authorized progression |
| [CRM-037](docs/tickets/CRM-037-campaigns-selection-export.md) | IN_REVIEW | Combined CI SUCCESS; user authorized progression |
| [CRM-038](docs/tickets/CRM-038-campaigns-email-history.md) | IN_REVIEW | Implementation authored; combined CI and release review pending |

Connector-only source implementation; local GitHub DNS unavailable. No local integrated tests claimed. No backend, schema, dependency, sending logic or production changes. Composer preference persistence is disabled in DEV preview only. Existing detail authorization and unscoped counts are release blockers addressed under CRM-036; listing does not expose these counts. CRM-034 preserves current-page CSV and existing delete contract; full export/deletion receipt work deferred to CRM-037. CRM-034 and CRM-035 authorized for execution; no PR/merge/deploy.

CRM-034 verification checkpoint: Isolated Node 22.16.0 `node --test tests/campaign-list.test.mjs`: 5/5 PASS, zero failures/skips. The three local source/test blobs exactly match Git at 0d0fb93 (verified with git hash-object). Integrated application build/lint/browser/backend NOT RUN locally because GitHub DNS is unavailable. [CI run 46573440787](https://github.com/ThunderKhan/crm-vsph/actions/runs/46573440787) for 0d0fb93 was pending at handoff. Independent review and maintainer visual/real smoke pending.


CRM-034 regression checkpoint: CI [46573440787](https://github.com/ThunderKhan/crm-vsph/actions/runs/46573440787) on 0d0fb93 completed FAILURE: backend job SUCCESS; frontend build, lint, campaign browser and Projects/Opportunities/Accounts browser gates SUCCESS; shared Contacts/creation browser suite 75/76 PASS, one timeout at contact-motion.browser.spec.mjs:1530 waiting for obsolete inline Edit Preview campaign button. Source review confirms new row overflow menu replaces this locator. Corrected both create/edit test locators to open named campaign action menu, then select Edit campaign; preserved form validation, retry, persistence and owner/name assertions. Strengthened read-only check to open the menu and assert Edit and Delete absent. Fresh CI required; no production behavior changed in this remediation. User accepted preview and authorized CRM-035; the next ticket remains blocked until fresh verification. No CRM-035 application implementation in this commit.

## Projects listing redesign (approved 2026-11-30)

Branch `feat/projects-redesign` from synchronized main `3cc49c0521ad023ab7527ff6b73ef17f01f50433`. CRM-030–033 reserved; coordinate with Opportunities CRM-026–029 and creation-experience CRM-014. [Specification](docs/projects-list-redesign.md).

| Ticket | Status | Evidence |
| --- | --- | --- |
| [CRM-030](docs/tickets/CRM-030-projects-workspace-foundation.md) | IN_REVIEW | CI 46420019573 SUCCESS; independent review and visual acceptance pending |
| [CRM-031](docs/tickets/CRM-031-projects-discovery.md) | IN_REVIEW | CI 46423009463 SUCCESS; review and visual acceptance pending |
| [CRM-032](docs/tickets/CRM-032-projects-relationship-context.md) | IN_REVIEW | CI 46425127165 SUCCESS; independent review pending |
| [CRM-033](docs/tickets/CRM-033-projects-selection-export.md) | IN_REVIEW | CI 46427074699 SUCCESS; release audit findings pending |

Local checkout blocked by GitHub DNS; isolated Node 22.16.0 helper/fixture tests 4/4 PASS (exact committed blob hashes matched); integrated runtime checks NOT RUN locally. Catalog inventory 219 skills; relevant excerpts reviewed: interface-design, React best practices, accessibility, TDD, verification-before-completion, writing-plans/to-tickets. Branch-specific CI includes project, contact and account browser suites, lint regression and isolated backend checks. Next: [final release audit](docs/projects-list-release-audit.md) hardening checkpoint implemented; fresh CI pending. Opportunities main merge reconciled at d3a84c6; combined CI pending. Creation branch reconciliation (if merged later), independent review and real smoke remain release gates. Foundation CI 46420019573 SUCCESS; user authorized progression. Local discovery helper tests 4/4 PASS, full integrated checks pending. No production changes or PR.

## Opportunities listing redesign (approved 2026-11-30)

Branch feat/opportunities-redesign from 3cc49c0521ad023ab7527ff6b73ef17f01f50433. Fork synchronized; CRM-026–029 reserved after checking creation-experience CRM-010–021 and upstream CRM-022–025. [Specification](docs/opportunities-list-redesign.md).

| Ticket | Status | Next action |
| --- | --- | --- |
| [CRM-026](docs/tickets/CRM-026-opportunities-workspace-foundation.md) | IN_REVIEW | CI 46420472960 SUCCESS; progression authorized; review pending |
| [CRM-027](docs/tickets/CRM-027-opportunities-discovery.md) | IN_REVIEW | CI 46422246973 SUCCESS; progression authorized; review pending |
| [CRM-028](docs/tickets/CRM-028-opportunities-commercial-context.md) | IN_REVIEW | CI 46425069285 SUCCESS; progression authorized; review pending |
| [CRM-029](docs/tickets/CRM-029-opportunities-selection-export.md) | IN_REVIEW | CI 46426863574 SUCCESS; final audit hardening CI pending |

Slice 01 reuses Contacts CSS and native Accounts listing patterns, with development-only fixture adapter and dedicated CI. Existing form, schema, API and stage contract unchanged. Local Git DNS failure prevents full checkout; no local runtime evidence, independent review or production writes. CI 46419516563 failed only on two Opportunities browser tests due to ambiguous record/action button names. Corrected three selectors; fresh CI 46420472960 SUCCESS (3/3 opportunity browser checks, frontend and backend jobs). User authorized CRM-027. Discovery adds bounded tenant-scoped query/filter options, personal views, date range, sorting, synthetic fixture and regression coverage; CI 46422246973 SUCCESS. User authorized CRM-028; exact decimal display, UTC close context, next step and scoped account/contact links added, shared list/detail projection and regressions authored; CI 46425069285 SUCCESS. User authorized CRM-029; page-local VIEW selection, explicit CSV/XLSX scope, confirmed hard deletion and failure recovery implemented; CI 46426863574 SUCCESS. Final audit [report](docs/opportunities-list-release-audit.md): upstream unchanged, activity authorization and detail deletion hardening authored, fresh CI pending. Independent review/visual release acceptance remain pending. Reconcile state with concurrent creation-experience branch on integration.

## Accounts listing redesign (approved 2026-11-30)

Branch `feat/accounts-redesign` from synchronized fork/upstream main `f59a9ff5c10d73a7d230f1d9863e48e76d613a59`. IDs CRM-022–025 reserved to avoid concurrent creation-experience CRM-010–021. [Specification](docs/accounts-list-redesign.md).

| Ticket | Status | Next action |
| --- | --- | --- |
| [CRM-022](docs/tickets/CRM-022-accounts-workspace-foundation.md) | IN_REVIEW | CI 46395713510 SUCCESS; progression authorized; independent review pending |
| [CRM-023](docs/tickets/CRM-023-accounts-discovery.md) | IN_REVIEW | CI 46397138891 SUCCESS; independent review and visual acceptance pending |
| [CRM-024](docs/tickets/CRM-024-accounts-relationship-context.md) | IN_REVIEW | Combined CI 46398703555 SUCCESS; detail authorization hardening pending fresh CI |
| [CRM-025](docs/tickets/CRM-025-accounts-selection-export.md) | IN_REVIEW | Combined CI 46398703555 SUCCESS; integration audit fixes pending fresh CI |

[Integration audit](docs/accounts-list-release-audit.md): combined baseline CI passed; new hardening and full lint gate require fresh results, independent review and maintainer visual acceptance. No form changes, schema changes or deployment. Integrator must reconcile STATE.md with concurrent branch at integration.

## CRM creation experience (new milestone)

User approved CRM-wide adaptive creation/data-entry modernization and requested vertical tickets and implementation. Fork and upstream main verified identical at `f59a9ff5c10d73a7d230f1d9863e48e76d613a59`. Feature branch `feat/creation-experience`. [Specification and inventory](docs/creation-experience.md).

| Ticket | Status | Next action |
| --- | --- | --- |
| [CRM-010](docs/tickets/CRM-010-contact-quick-create.md) | IN_REVIEW | Full 56 browser + 60 unit/fixture PASS at bae73e5; independent review pending |
| [CRM-011](docs/tickets/CRM-011-contact-advanced-create.md) | IN_REVIEW | Full integrated rerun PASS at bae73e5; independent review pending |
| [CRM-012](docs/tickets/CRM-012-account-create-edit.md) | IN_REVIEW | Local build/lint, account tests and full browser PASS at bae73e5; independent review pending |
| [CRM-013](docs/tickets/CRM-013-opportunity-create-edit.md) | IN_REVIEW | Local build/lint, opportunity tests and full browser PASS at bae73e5; independent review pending |
| [CRM-014](docs/tickets/CRM-014-project-create-edit.md) | IN_REVIEW | Project checks PASS at d731377; independent review pending |
| [CRM-015](docs/tickets/CRM-015-campaign-create-edit.md) | IN_REVIEW | Campaign checks PASS; full browser 61/62 + contact rerun 5/5; root cause unconfirmed |
| [CRM-016](docs/tickets/CRM-016-task-create-edit.md) | IN_REVIEW | Local build/lint, 3 task + 25 fixture + 3 focused browser PASS at 7f25af8; full regression pending |
| [CRM-017](docs/tickets/CRM-017-activity-data-entry.md) | IN_REVIEW | Build/lint, helper 3/3 and focused browser 2/2 PASS at b565a99; full regression and independent review pending |
| [CRM-018](docs/tickets/CRM-018-template-profile-data-entry.md) | IN_REVIEW | Build/lint, helper 3/3 and focused browser 3/3 PASS at b565a99; full regression and independent review pending |
| [CRM-019](docs/tickets/CRM-019-employee-invitation-access.md) | IN_REVIEW | Local build/lint, helper 3/3, fixture 26/26, focused browser 3/3 PASS at 8043ec1; independent review pending |
| [CRM-020](docs/tickets/CRM-020-platform-admin-forms.md) | IN_REVIEW | Local build, scoped lint, 115 frontend unit and 76 browser PASS at c8fe875; independent review pending |
| [CRM-021](docs/tickets/CRM-021-creation-release-review.md) | BLOCKED | c8fe875: 277 passed, 6 DB skipped; merge current main a8ee8d4; combined regression and independent review pending |

Connector-only checkout; GitHub DNS unavailable in local container. No PR/merge/deploy authorized. Existing ledger entries retained.

## Contact email preview (PR #12/#13 merged; fullscreen follow-up)

- [CRM-009](docs/tickets/CRM-009-contact-email-preview.md) — IN_PROGRESS; approved vertical slice, shared contact email rendering and isolated recipient preview. Original base: `9ec46e9`; synchronized base: `49b0ed3` (PR #11).
- Source committed on fork feature branch. Focused isolated Node renderer tests 4/4 PASS; isolated Chromium document helper checks PASS with synthetic logo and mocked fetch. Exact evidence and limits recorded in CRM-009. Git checkout blocked by DNS; full app lint/build/HTTP/Playwright and independent review pending. No production writes or delivery; no migration.
- Review F-01–F-06 remediation implemented on this branch: bounded rendering and scalar input, native inert parsing, link styling, mocked HTTP parity coverage, interaction coverage and scoped lint gate. Focused red/green and mocked handler/provider evidence in CRM-009 (8/8 isolated Node tests, Chromium helper pass, committed renderer/test/helper blob hashes verified); full HTTP and browser gates pending.
- Ticket renumbered from CRM-005 to CRM-009 after PR #11; integrated checks pending.
- PR #12 merged at `bd8d978`. CI [46379106245](https://github.com/vsph-global/crm-vsph/actions/runs/46379106245) backend, isolated DB, frontend model/build and dashboard lint PASS; strict contact lint FAIL at EmailPreview.jsx:11, browser checks SKIPPED. Corrective branch from current main aligns memo dependencies and adds stable srcdoc regression. Fresh CI and hosted acceptance pending.
- PR #13 merged at `6bd26d8`; CI [46380311933](https://github.com/vsph-global/crm-vsph/actions/runs/46380311933) SUCCESS, including strict contact lint and browser suites. Stakeholder requested full-screen Preview; user approved interpretation. Branch `feat/contact-email-fullscreen` from synchronized main. Native-dialog layout-only implementation and browser regression; isolated Chromium geometry PASS on synthetic markup, full app checks pending.
- FS-01–03 remediation and Impeccable/anti-slop/motion pass: reading floor, reduced layout churn, keyboard retry recovery, compact metadata and synthetic stress/retry tests. Isolated Chromium stress checks passed; full application verification pending. See CRM-009 for limits.
- Next action: local visual acceptance and fresh CI on fullscreen follow-up before PR merge; production smoke without delivery, then close CRM-009.

## Contacts listing redesign (merged upstream in PR #11)

Approved 2026-11-30. Fork branch created directly from upstream main ee9acfaa78c38a218c47c9b30b69916b7d8140d4, which includes both dashboard and login merges; fork main was 6b34385. See [approved specification](docs/contacts-list-redesign.md).

| Ticket | Status | Next action |
| --- | --- | --- |
| [CRM-005](docs/tickets/CRM-005-contacts-workspace-foundation.md) | DONE | CI green; user review and acceptance reported |
| [CRM-006](docs/tickets/CRM-006-contacts-discovery.md) | DONE | CI green, user approved preview |
| [CRM-007](docs/tickets/CRM-007-contacts-outreach-context.md) | DONE | User approved; integrated CI green |
| [CRM-008](docs/tickets/CRM-008-contacts-selection-export.md) | DONE | User approved; combined CI green |

Upstream PR #9 (`b375a2974224c9e492bac54fbbd9f09ec0e6de2d`) integrated by a two-parent merge; original branch base retained. User approved the populated listing and checkbox motion on 2026-11-30; this is visual feedback, not full acceptance testing. Local populated listing preview added at `/dev/contacts-preview` using existing development-only session/API isolation and 28 synthetic records. Preview fixture/browser checks added, not run in this session. User-requested visual polish scopes input sizing to 16px checkboxes with 36×44px targets, removes redundant idle selection/header text and nested search borders; responsive regression authored, not run. Added user-requested checkbox shape morph, press compression and tick reveal with native selection and reduced-motion support; motion regression authored, not run. Post-sync source review corrected list refresh after confirmed relationship or DNC preference changes in the existing detail workspace. Listing utility tests rerun on exact blobs: 4/4 PASS; new browser regression NOT RUN. Existing contact CI push trigger extended only to feat/contacts-redesign, and listing tests included in contact model script; CI evidence pending. No backend or migration changes, independent review, PR or deployment. Local git fetch unavailable (DNS failure); build, lint and browser tests NOT RUN. Listing utility tests 4/4 PASS on exact committed blobs ae36fb9f and 6da5593d (verified via git hash-object); no full project runtime available. Existing dashboard and login evidence below is historical; upstream merge verified in Git, hosted deployment not verified.

CI run [46357882021](https://github.com/ThunderKhan/crm-vsph/actions/runs/46357882021) on da86328: contact model/preview/motion 39/39, browser 24/24, build and strict contact lint PASS; backend 65/65 plus contact HTTP 1/1 and isolated MySQL gates PASS. Overall FAIL due to historical lint baseline counting two unchanged upstream campaign component errors as new. Verified component, ESLint config, lockfile and comparator blob equality with upstream b375a29. Listing branch uses pinned synchronized upstream as baseline; original detail branch baseline and all lint rules retained. Fresh CI and independent review pending. CRM-006 remains blocked; no backend or new feature changes in this checkpoint.

Fresh CI [46358507822](https://github.com/ThunderKhan/crm-vsph/actions/runs/46358507822) at 46bc2ac SUCCESS: 39/39 frontend Node, 24/24 Chromium, build, strict contact lint, regression lint (101 vs 101, no new findings), backend 65/65 and contact HTTP 1/1, isolated database/Prisma checks. CRM-005 moved to IN_REVIEW, not DONE; independent review and remaining manual criteria pending. CRM-006 contract prepared in ticket, no implementation while blocked. Upstream remains b375a29. No PR/deployment.

User reported review complete and authorized CRM-006 on 2026-11-30. CRM-005 accepted; remaining manual release checks retained. CRM-006 now implements validated server-side filters and stable sort, linked owner/account options restricted to CONTACTS VIEW and tenant scope, compact real UI and isolated fixtures. New unit/HTTP/browser tests authored, not run; full CI pending. No migration, permission-policy change or deployment. Recently added date window not specified and deferred.

CRM-006 CI [46359875094](https://github.com/ThunderKhan/crm-vsph/actions/runs/46359875094) at 71f00ab SUCCESS (40 frontend model, 24 browser, 69 backend, contact HTTP 1/1, no new lint findings); user accepted preview and authorized CRM-007. Outreach scope traced to actual CONTACTS/TASKS VIEW routes and employee self-assignee filtering. CRM-007 adds opt-in batched dates only and permission-scoped due view, synthetic fixtures and tests. Fresh CI pending; no migration/deployment or new permission grants. Platform-wide enrichment is unavailable without tenant context. CRM-008 ready but not started.

Upstream PR #10 at 9ec46e9366707fa69fb5d659065ab08e866769e0 merged; fork main fast-forwarded. Listing ticket IDs renumbered CRM-005–008 (formerly CRM-003–006) to preserve unique upstream CRM-003/004 IDs. Canonical readable code routes, legacy links, email attachment UI/transport and both suites preserved; current listing routes use canonical codes. Pre-merge outreach CI 46361113657 frontend 41/41 Node, 25/25 browser PASS, backend failure at due count assertion explained by the existing Manager task's omitted date defaulting to now; explicitly null unscheduled fixture, retain assertion. User accepted outreach visually; integrated CI pending. No PR or deployment from listing branch.

CRM-008 selection/export implemented in a separate commit after sync and user authorization: explicit page/selected export scope, CSV formula protection, VIEW-based selection and DELETE-gated sequential writes, retained failed selections, page/filter resets. New unit/browser/HTTP tests authored; combined CI pending (supersedes integration run if canceled by branch concurrency). No production deployment or migration.

Integrated CI [46361801735](https://github.com/ThunderKhan/crm-vsph/actions/runs/46361801735) at 3dfb0a9 SUCCESS: 46/46 frontend Node, 29/29 browser, 75/75 backend, contact HTTP 1/1, build/lint/isolated DB gates passed. CRM-007 accepted; independent high-risk release review remains. CRM-008 code at de08498, fresh CI [46362155129](https://github.com/ThunderKhan/crm-vsph/actions/runs/46362155129) running when recorded. Documentation-only checkpoint.

Final listing implementation CI [46362155129](https://github.com/ThunderKhan/crm-vsph/actions/runs/46362155129) at de08498 SUCCESS: frontend 49/49 Node, 31/31 browser, backend 75/75, contact HTTP 1/1, production build, strict contact lint, no new lint findings (101 vs 101), isolated DB/Prisma checks. User approved CRM-008; all four tickets accepted. Fork main and upstream main both 9ec46e9; feature branch zero behind at 6c7cb87 (documentation-only child of tested revision). No schema changes. Independent release review and staging role/viewport checks pending; next action upstream review PR upon explicit authorization, not merge/deploy.

Stakeholder requested final flat listing before merge: remove white panel and listing-specific outer/horizontal inset, use native shell background, preserve shared shell gutters, readable table-cell spacing and control hit targets. CSS-only runtime change plus responsive computed-style browser regression. Fresh CI and stakeholder visual confirmation pending; no PR, merge or deployment.

User approved final visual refinement: consolidated discovery toolbar, independent due toggle, aligned page selection, prioritized column widths and next follow-up, accessible full-value tooltips, stronger contrast and restrained reduced-motion-aware feedback. One scoped implementation commit plus browser regressions; prior flat-layout CI 46366866716 green; new CI pending. No API, database, shell or deployment changes.

Four final refinements approved: plain fixed-table col percentages with identity absorbing remainder, native-grey sticky desktop header, tighter hierarchy and readable codes/placeholder, relative follow-up labels with exact dates retained. Removed redundant column-width overrides. Added actual rendered width/sticky-scroll assertions and calendar date tests. Prior CI 46367736666 SUCCESS; fresh CI pending. Quick outreach and due-priority sorting intentionally deferred. No backend/schema/deployment changes.

User approved Excel extension to CRM-008 before PR: genuine styled XLSX alongside unchanged CSV scope and columns, accessible format chooser, bounded client-only stored-ZIP OOXML writer, typed literal text, brand palette, frozen header and autoFilter. Unit archive integrity/structure and browser download regressions added. Fresh CI, workbook-reader verification and user review pending. No data retrieval, dependency, API, schema or deployment changes.

Initial Excel run 46369599875 model/build passed, strict contact lint failed. Replaced control-character regex with explicit code point validation and added invalid XML/Unicode coverage; no lint suppression. Fresh CI pending.

## Contact links and email attachments (merged upstream in PR #10)

- [CRM-003](docs/tickets/CRM-003-contact-readable-links.md) — IN_REVIEW; canonical contact-code route, UUID compatibility and tenant-scoped lookup.
- [CRM-004](docs/tickets/CRM-004-contact-email-attachments.md) — IN_REVIEW; transient local attachments through existing Resend transport.
- Base: upstream and fork main `b375a29` after fast-forward. User authorized both slices; no dependencies between them, shared feature branch requested.
- Application source implemented on the feature branch; 5/5 isolated attachment validation tests passed (four source/test blob hashes matched remote). Readable-route DB, mocked transport, full build/lint/browser suites and independent review pending. Checkout blocked in the sandbox by GitHub DNS resolution.
- Next action: fetch feature branch locally, run applicable regression gates, inspect rendered behavior and record review evidence. No production email, DB write or deployment.

## Dashboard scroll hotfix (fix/dashboard-scroll-overflow)

Base: upstream main `ee9acfa` (merged dashboard PR #8). User confirmed live dashboard loads, then reported a second vertical scrollbar and excessive blank space below the final cards. Source inspection identifies the compact viewport shell missing outer overflow containment. Scope: dashboard/preview shell only; contain outer overflow, contain inner overscroll, reset document scroll when switching shell modes. Desktop/mobile authenticated mocked browser checks assert bounded document, accessible inner scrolling and normal bottom padding. Existing CI extended to hotfix branch; fresh results pending. No backend, schema, hosting or production changes. Original production issue not independently reproduced in this environment; verify after deployment.

## Dashboard redesign (merged in PR #8)

The user explicitly authorized a sequential single-branch redesign without tickets. Base: c5a14277df2b7166f642de0e16ebebee3d6ef27e (fork and upstream main matched). React dashboard preview uses existing V2 shell and isolated fixtures. User approved visual design and backend integration after 80ea6fe: focused browser 1/1 and full preview suite 16/16 passed locally; prior 10/10 unit and Vite build passed at ae19efd. Live dashboard source now uses additive authenticated overview/target API, existing task/call and creation paths, and an additive dashboard preference migration. No production database operation performed. See [preview instructions and evidence](docs/dashboard-redesign/PREVIEW.md). Developer-reported checks at 213c6d4: Node 3/3 and browser 6/6 passed; production build passed with a size warning; full lint failed with one new dashboard-specific error and findings in unchanged files. Stage constants extracted to address the new error. Contact-inspired interaction refinement and source audit added: reversible task completion, moving selection indicator, chart readout, focus and reduced-motion handling. New tests are authored but not run. Compact V2 refinement adds grouped fixture-backed sparklines, immediate metric feedback, bounded chart curves, work progress/undo, timeline and preview-only layout correction. Developer reported 6/6 Node tests, 11/11 browser tests, Vite 8.4.0 build success (chunk-size warning) on 33ccd13. The approved role-aware welcome header now replaces generic dashboard headings and scope labels; Workflow/reporting refinement adds custom dates, permission-projected preview navigation, local quick actions and opt-in targets; real metric definitions/route gaps documented in docs/dashboard-redesign/METRIC_CONTRACT.md. Developer reported Prisma validation/generation and 6/6 backend Node tests passed at fe8865a; local migration blocked by P1011 TLS. Dashboard CI run 46350483959 verified isolated MySQL migration, idempotent deployment, schema parity, dashboard authenticated DB integration and locked frontend build/preview isolation; backend 63/64, contact regression rejected the DB name; scoped lint failed on a ref cleanup warning, browsers skipped. Corrected CI database naming and stable request-invalidation callback; subsequent CI run 46351095730 at 5e65c29 passed: 64/64 backend, 44/44 frontend model tests, 18/18 dashboard browser, 20/20 contact browser, schema parity and scoped lint. Independent security review and hosted release remain pending. No live DB mutation or deployment authorized. See docs/dashboard-redesign/INTEGRATION.md for deployment order and exact verification limits. Merged upstream main 6b34385 (login redesign); shared API client retains both login request handling and isolated development previews. Combined regression CI pending; no deployment performed. The infrastructure ledger below is historical.

## Current milestone

Agent infrastructure setup on the personal fork `ThunderKhan/crm-vsph`, branch `chore/agent-infrastructure`. Dashboard discovery and redesign are separate work and have not been authorized by this setup.

## Baseline and evidence

- Inspected branch baseline: [705259c](https://github.com/ThunderKhan/crm-vsph/commit/705259c9cd0dcb2f2d365dd640587d65720fe83d).
- The [prior infrastructure audit](docs/AGENT_INFRASTRUCTURE.md) records imported library provenance, compatibility findings and baseline application equality for the previous commits. Its findings are historical, not fresh runtime evidence.
- This follow-up introduces the state ledger, ticket conventions, product context and agent entry-point documentation only. Inspect Git history and diff to verify the actual resulting commit.
- Runtime/build/lint/browser checks: NOT RUN for documentation-only setup. No new CI or runtime behavior is certified.

## Ticket frontier

| Ticket / work item | Status | Blocked by | Evidence / next action |
| --- | --- | --- | --- |
| Agent infrastructure follow-up (this setup) | IN_REVIEW | None | Review the documentation diff and integration before merge. |
| Dashboard discovery (prospective, not a ticket yet) | DRAFT | Explicit scope approval | Audit current dashboard and confirm intended metrics, users and access rules once authorized. |

No approved implementation ticket is currently ready. Do not manufacture a feature backlog or assume approval from this ledger.

## Open questions and risks

- Dashboard personal scope versus tenant-wide module visibility remains a known policy question; see [ENGINEERING.md](ENGINEERING.md). Resolve it with the product owner before changing permissions or metrics.
- Root and frontend design guidance differ in places. Apply the existing precedence rules, not a global restyle.
- Existing contact-specific CI is not a repository-wide quality gate. Broader CI or branch protection requires separate review and authorization.

## Login redesign branch (30 November 2026)

- [CRM-002](docs/tickets/CRM-002-login-experience-redesign.md) — merged into upstream main at `6b34385`; original branch `feat/login-redesign`, based on shared main `c5a1427`.
- User-approved Hirael-inspired layout plus anti-slop/engineering audit corrections; runtime checks and independent review pending. Existing login DB integration requires no schema change; central-platform end-to-end verification remains externally dependent per integration contract. Login implementation now included in the dashboard branch by merge; hosted production state not verified.
- Next action: verify combined login/dashboard regression and hosted integration as applicable.

## Handoff

- Next authorized action: review the infrastructure documentation changes and confirm whether to integrate the branch.
- After explicit approval for dashboard discovery, create a scoped spec and propose a dependency-aware ticket breakdown. Do not implement until approved.
- When resuming, verify HEAD, worktree status, scope and ticket dependencies. Record actual results and blockers in the ticket; keep this ledger concise.

### Contact feature verification follow-up (2026-11-30)
Developer reports 101 unit tests passed, 5 database-dependent tests skipped, 0 test failures. Scoped frontend lint failed on attachment filename regex; corrected without weakening validation. Re-run frontend contact tests and scoped lint, confirm build output, run browser and isolated database regression before review/merge. No deployment authorized.

Developer-reported at 4cfeb29: scoped contact lint PASS, contact workspace 16/16 PASS; Vite build FAIL (Windows extensionless import collision), browser BLOCKED (Playwright absent). Utility renamed and component import made explicit on feature branch; re-run lint, unit tests, production build and browser suite with CI-pinned Playwright installed. No production changes.

Contact preview follow-up: existing development-only contact preview extended for code routes, list navigation, legacy UUID demonstration, simulated attachment validation; shared layout now recognizes code paths. User can run frontend npm run dev and open /dev/contact-preview?contact_code=CON-000003. No authentication or backend required. New tests authored; runtime verification pending.

Developer-reported at 4983dfc: lint PASS, workspace 16/16 PASS, Vite build PASS (chunk warning), browser 21/21 PASS. User visually approved 3179771 preview and requested attachment microinteractions; implemented scoped CSS motion, accessible feedback, immediate removal, and a focused browser regression on same branch. Latest full checks, DB integration, independent review and actual email delivery remain unverified. No live send performed.

At 43c827b developer reports scoped lint, 16/16 workspace, 14/14 preview, production build and 23/23 browser tests PASS; previous backend 64 pass/5 skip and motion 9/9 pass. User accepted preview. Both tickets IN_REVIEW; open upstream PR, await existing PR CI (isolated MySQL and locked build) and independent review. No live email or deployment performed.

### Creation experience release corrective pass (CRM-021, 2026-11-30)

Maintainer authorized the five review findings after local e6b0c3e verification (359 pass, 9 DB skips). Corrective source and regression tests address serialized invitations/membership writes, direct owner invariants, partial account/opportunity/project edits and dedicated CI. Focused Node 22.16.0 tests 14/14 passed on exact eight helper/test blobs at 5bef4f4; full corrective revision verification, isolated DB tests and independent human review pending. See docs/tickets/CRM-021-creation-release-review.md and docs/creation-release-audit.md. Dependency/TLS risks remain separate. No PR, merge or deployment authorized in this corrective pass.

CRM-035 checkpoint: CRM-034 remediation [CI 46575340878](https://github.com/ThunderKhan/crm-vsph/actions/runs/46575340878) completed SUCCESS on exact branch head 2dc40e5. User accepted preview and authorized CRM-035. Independent final review remains pending. Discovery, owner options, UTC filters, stable sorting and tests authored; combined CI pending. CRM-036 blocked pending verification and authorization. No schema/dependency or delivery engine changes.

CRM-035 verification: Node 22.16.0 focused tests on Git-hash-verified copies from 1356295: backend campaign-list-query.test.js 5/5 PASS; frontend campaign-list.test.mjs 6/6 PASS, zero failures/skips. Full checkout unavailable locally (GitHub DNS resolution failed). [Combined CI run 46577504478](https://github.com/ThunderKhan/crm-vsph/actions/runs/46577504478) status pending at handoff. Integrated browser, build, lint and database acceptance depend on this CI; no independent review or maintainer preview yet.

CRM-036 checkpoint: CRM-035 [CI 46577504478](https://github.com/ThunderKhan/crm-vsph/actions/runs/46577504478) SUCCESS on 1356295; subsequent 1f17605 documentation-only; user authorized CRM-036. Relationship authorization, live parent checks, safe counts and detail rendering implemented; combined CI pending. CRM-037 remains blocked. No schema, dependency or delivery changes.

CRM-037 checkpoint: CRM-036 [CI 46579602648](https://github.com/ThunderKhan/crm-vsph/actions/runs/46579602648) SUCCESS on exact branch head 7087c31; user authorized CRM-037. VIEW selection, safe CSV/XLSX, exact delete receipts, partial failure retry and detail confirmation implemented; regression tests authored, fresh CI pending. CRM-038 remains blocked. No schema, dependency or delivery changes.

CRM-038 checkpoint: CRM-037 [CI 46581576961](https://github.com/ThunderKhan/crm-vsph/actions/runs/46581576961) SUCCESS on exact branch head f0df6c2; user authorized CRM-038. Email history discovery, metadata summary, responsive workspace, native details, exports and synthetic send tests implemented. Combined CI pending; no PR/merge/deploy. No schema, dependency, composer or delivery engine changes. Independent review and local visual/smoke acceptance required before release.
