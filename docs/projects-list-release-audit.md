# Projects redesign — final integration audit (2026-11-30)

## Verdict
Standalone Projects implementation passes its automated release gates; release acceptance is BLOCKED pending targeted security remediation, integration reconciliation and maintainer smoke/independent review. This is the implementer's source/evidence review, not independent approval. No application code changes, PR, merge, deployment or production data access in this audit.

## Immutable revisions and scope
- Project audit head: 7c77162367f673556782d9050951f7cc9815ee7f; tested application revision: f6c405db5e311c70465adb53fb6a387154c31fb1. The intervening commit changes five Markdown files only.
- Fork main and upstream vsph-global/crm-vsph main: 3cc49c0521ad023ab7527ff6b73ef17f01f50433; same as feature baseline. Compare returned 29 changed files, 8 commits ahead before audit documentation. No schema/lockfile changes.
- Compared concurrent fork branches at ea4ecd3dbcbade7065d6ca0b87d44710ec945b77 (creation) and ede7c22d4221dbab9816d434ddb83acc2dd65f9b (opportunities). Not merged or combined-tested.
- Reviewed standing AGENTS/ENGINEERING/ticket rules, Projects specification, project route/controller/query/context, auth/entitlement, related activity/call/task authorization, list/detail and API client, preview guards, spreadsheet and selection paths, CI configuration and logs.

## Executed evidence (GitHub Actions logs)
[46427074699](https://github.com/ThunderKhan/crm-vsph/actions/runs/46427074699) SUCCESS on f6c405d; both jobs complete.
- Node combined list/export suites 20/20; Contacts workspace 26/26, preview 19/19, motion 9/9 = 74/74 frontend Node tests.
- Projects browser 8/8, Accounts 8/8, Contacts 42/42 = 58/58 Playwright tests.
- Isolated MySQL focused project and account HTTP tests 1/1 each; full backend 101/101, zero skipped. Focused HTTP tests also occur in full suite, so do not count as unique additional tests.
- Build, scoped lint, full repository lint regression, Prisma validation/generation, guarded bootstrap, schema consistency passed.
- CI browser fixtures are synthetic and fail closed; not a real authenticated frontend-to-backend CRUD run. Local git ls-remote failed again (DNS could not resolve github.com), so no local runtime, combined worktree merge, screenshot or real application smoke. Independent reviewer not available.

## Audit findings

### P1 — inherited activity permission bypass (release blocker)
- backend/src/controllers/activity.controller.js unchanged from base (blob fafb8c27b718f740909b587c22e86bbb0c200868). getActivity checks canAccessModule rather than canDoAction(..., "VIEW"), then queries related calls and tasks and returns subjects, descriptions, names and status. It does not enforce CONTACTS:VIEW for calls or TASKS:VIEW for tasks, or employee task-assignee visibility. ProjectDetailView renders Activity without those grants. Normal call and task routes require VIEW; getTasks restricts employees to their own assignee ID. Parent live and tenant predicates exist, but do not resolve these action-level gaps.
- Source-confirmed access-control discrepancy, not a live exploit or a newly introduced regression. Shared endpoint affects other entities too. Recommend explicit parent VIEW, independent related visibility and existing task ownership predicates; do not broaden roles. For platform-wide requests, ensure related parent/record tenant consistency. Confirm policy with maintainer and add synthetic HTTP negative cases for parent grant, contact/task grants, other assignee, foreign/deleted entity and legitimate permitted activity. Add frontend restricted/unavailable state as required. Requires separate authorized hardening before release; no change to shared activity code during audit.

### P2 — concurrent integration overlap (release gate)
- Opportunities overlaps ContactExport.jsx, contactExcel.js, main.jsx, session.js and STATE.md. Both branches independently extend the same dispatcher, widths/noun selection and dev preview guards. Taking either side wholesale breaks the other module. Resolve additively: preserve Projects/Opportunities/Accounts/Contacts workbook writers, both preview routes and DEV-only identity/API guards; retain state histories. Run both release workflows and all shared export/browser suites on the combined revision.
- Creation branch overlaps Projects.jsx and STATE.md. Compared patch shows CREATE gate and legacy edit aria-label. New Projects already guards New project and named row action trigger; preserve the intent, AddProjectModal props, onSuccess/onClose and the creation branch's separate form implementation. Test create/edit through actual combined UI, not just preview. No branch merge performed.

### P2 — detail action accessibility and date consistency
- Existing ProjectDetailView nests actionable button elements inside a Button rendering a button; trigger lacks accessible label, outside/Escape/focus behavior; this is invalid interactive nesting. Detail also uses local-time date display while new list uses UTC. Fix a small accessible sibling action menu and align date semantics with approved list convention if authorized; test keyboard, direct detail and deletion. Do not redesign detail or form. Existing defect predates this feature; detail deletion change makes this path relevant.

### P2 — release validation scope
- Projects workflow is push-only on feat/projects-redesign and code paths; not a permanent upstream PR/main gate. Existing run proves application revision and doc-only successor, not future combined merge. Maintainer needs combined CI evidence, PR gate coverage/approved workflow strategy and local visual + real isolated backend CRUD smoke. No invented screenshot/approval.
- Existing tests do not explicitly delay an older list response then resolve it after a new one. Source effect cleanup/keying suppresses stale results; add deterministic delayed-response regression during hardening. Preview deliberately blocks create/edit writes, so actual form integration must be verified separately.

## Verified boundaries
Project endpoints require authenticated active entitled identity and explicit VIEW/CREATE/EDIT/DELETE. Client tenant derived from auth. Live project detail/update and bulk delete validated; exact affected count, duplicate/no-op/foreign/deleted handling tested. Related list metrics independently permission-gated and tenant-scoped, no unauthorized count/false zero; platform-wide metrics unavailable by design. CSV neutralizes formula prefixes, XLSX literal inline strings and bounded page/selection scope; shared regressions passed. No migration/dependency/deployment changes.

## Required release sequence
1. Authorize scoped hardening for P1 and detail/menu/stale-response verification, resolve shared policy with maintainers.
2. Fresh branch CI and independent security review; preserve all project ticket criteria.
3. Coordinate integration order with creation/opportunities owners; reconcile overlapping shared files on a dedicated integration revision; combined CI including all four module regressions.
4. Maintainer smoke against isolated local API/DB: authenticated create/edit/view/delete, permissions, search/filters, select/export, 360/768/1440, keyboard, reduced motion; confirm no production data. Inspect actual rendered screens.
5. Open PR only when authorized; merge/deploy separately. Normal revert/redeploy by maintainer; no schema migration expected. Application revert does not restore user-deleted records; use approved recovery process, never production mutation as testing.

Tickets remain IN_REVIEW pending independent review/integration. No release-ready claim.

## Authorized remediation checkpoint
User authorized P1/P2 hardening. Shared Activity now validates entity/id, requires parent VIEW, gates related calls/tasks independently, applies employee assignee visibility, scopes even platform queries to parent tenant, excludes deleted contacts/records, redacts contact names for task-only viewers and suppresses foreign/deleted author names. No raw error response. Project detail sibling menu supports focus/Escape/outside dismissal and receipt lock, UTC project date and restricted activity tab. Deterministic delayed-response preview regression and isolated HTTP denial/positive tests authored. PR workflow trigger added for main-targeted code changes; combined branch revision and maintainer visual/real CRUD smoke remain pending. Fresh CI needed. No branch merge, PR, migration or deployment.

## Main synchronization — 2026-11-30
User authorized merge of updated fork main into Projects. Upstream and fork main matched d3a84c6089dab73fd80343b593698ba9b8657009 (merged Opportunities redesign). Previous Projects hardening CI 46430028467: completed/success. Six overlapping paths reconciled: STATE preserves both histories; shared activity retains comprehensive tenant, VIEW and assignee guards plus upstream's stricter Opportunity Contacts VIEW requirement and 404 for foreign parent; export writer/menu support all four resources and both DEV preview entry points. Combined Projects workflow runs Opportunities unit, browser, lint and isolated HTTP gates in addition to existing suites. All nonoverlapping upstream files retained verbatim from main Git tree. No change to main or deployment; new combined CI pending. Creation branch not merged; independent review/maintainer smoke outstanding.
