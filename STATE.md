# VSPH CRM — current engineering state

Last updated: 2026-11-30

Read [AGENTS.md](AGENTS.md) for standing rules, [ENGINEERING.md](ENGINEERING.md) for verification gates, and [ticket workflow](docs/tickets/README.md) for lifecycle and handoff conventions. This file is a short index of current work, not a product spec or substitute for Git, tickets, or test evidence.

## Contacts listing redesign (active on feat/contacts-redesign)

Approved 2026-11-30. Fork branch created directly from upstream main ee9acfaa78c38a218c47c9b30b69916b7d8140d4, which includes both dashboard and login merges; fork main was 6b34385. See [approved specification](docs/contacts-list-redesign.md).

| Ticket | Status | Next action |
| --- | --- | --- |
| [CRM-003](docs/tickets/CRM-003-contacts-workspace-foundation.md) | DONE | CI green; user review and acceptance reported |
| [CRM-004](docs/tickets/CRM-004-contacts-discovery.md) | DONE | CI green, user approved preview |
| [CRM-005](docs/tickets/CRM-005-contacts-outreach-context.md) | IN_PROGRESS | Outreach aggregation, due view and preview implemented; CI pending |
| [CRM-006](docs/tickets/CRM-006-contacts-selection-export.md) | READY | Sequence after CRM-004 shared listing changes |

Upstream PR #9 (`b375a2974224c9e492bac54fbbd9f09ec0e6de2d`) integrated by a two-parent merge; original branch base retained. User approved the populated listing and checkbox motion on 2026-11-30; this is visual feedback, not full acceptance testing. Local populated listing preview added at `/dev/contacts-preview` using existing development-only session/API isolation and 28 synthetic records. Preview fixture/browser checks added, not run in this session. User-requested visual polish scopes input sizing to 16px checkboxes with 36×44px targets, removes redundant idle selection/header text and nested search borders; responsive regression authored, not run. Added user-requested checkbox shape morph, press compression and tick reveal with native selection and reduced-motion support; motion regression authored, not run. Post-sync source review corrected list refresh after confirmed relationship or DNC preference changes in the existing detail workspace. Listing utility tests rerun on exact blobs: 4/4 PASS; new browser regression NOT RUN. Existing contact CI push trigger extended only to feat/contacts-redesign, and listing tests included in contact model script; CI evidence pending. No backend or migration changes, independent review, PR or deployment. Local git fetch unavailable (DNS failure); build, lint and browser tests NOT RUN. Listing utility tests 4/4 PASS on exact committed blobs ae36fb9f and 6da5593d (verified via git hash-object); no full project runtime available. Existing dashboard and login evidence below is historical; upstream merge verified in Git, hosted deployment not verified.

CI run [46357882021](https://github.com/ThunderKhan/crm-vsph/actions/runs/46357882021) on da86328: contact model/preview/motion 39/39, browser 24/24, build and strict contact lint PASS; backend 65/65 plus contact HTTP 1/1 and isolated MySQL gates PASS. Overall FAIL due to historical lint baseline counting two unchanged upstream campaign component errors as new. Verified component, ESLint config, lockfile and comparator blob equality with upstream b375a29. Listing branch uses pinned synchronized upstream as baseline; original detail branch baseline and all lint rules retained. Fresh CI and independent review pending. CRM-004 remains blocked; no backend or new feature changes in this checkpoint.

Fresh CI [46358507822](https://github.com/ThunderKhan/crm-vsph/actions/runs/46358507822) at 46bc2ac SUCCESS: 39/39 frontend Node, 24/24 Chromium, build, strict contact lint, regression lint (101 vs 101, no new findings), backend 65/65 and contact HTTP 1/1, isolated database/Prisma checks. CRM-003 moved to IN_REVIEW, not DONE; independent review and remaining manual criteria pending. CRM-004 contract prepared in ticket, no implementation while blocked. Upstream remains b375a29. No PR/deployment.

User reported review complete and authorized CRM-004 on 2026-11-30. CRM-003 accepted; remaining manual release checks retained. CRM-004 now implements validated server-side filters and stable sort, linked owner/account options restricted to CONTACTS VIEW and tenant scope, compact real UI and isolated fixtures. New unit/HTTP/browser tests authored, not run; full CI pending. No migration, permission-policy change or deployment. Recently added date window not specified and deferred.

CRM-004 CI [46359875094](https://github.com/ThunderKhan/crm-vsph/actions/runs/46359875094) at 71f00ab SUCCESS (40 frontend model, 24 browser, 69 backend, contact HTTP 1/1, no new lint findings); user accepted preview and authorized CRM-005. Outreach scope traced to actual CONTACTS/TASKS VIEW routes and employee self-assignee filtering. CRM-005 adds opt-in batched dates only and permission-scoped due view, synthetic fixtures and tests. Fresh CI pending; no migration/deployment or new permission grants. Platform-wide enrichment is unavailable without tenant context. CRM-006 ready but not started.

## Dashboard scroll hotfix (merged in PR #9)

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
