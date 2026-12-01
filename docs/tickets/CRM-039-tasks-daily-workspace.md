# CRM-039 — Daily task workspace

- Status: IN_REVIEW
- Feature/spec: [Tasks workspace](../tasks-redesign.md)
- Blocked by: None; maintainer approved 2026-12-01
- Owner/session: Tasks redesign implementation session
- Branch/base revision: feat/tasks-redesign / dfa9e1fd10198f8c66944957721c22fb028d61aa
- Risk: High (authorization and API queries)

## Objective
Employee or admin can find, create, assign and complete daily work in the new List workspace.

## Required reading
- [AGENTS.md](../../AGENTS.md), [ENGINEERING.md](../../ENGINEERING.md), [PRODUCT.md](../../PRODUCT.md), [STATE.md](../../STATE.md)
- [Tasks spec](../tasks-redesign.md), [Role and task workflow](../CRM_ROLE_AND_TASK_WORKFLOW.md), [CRM-016](CRM-016-task-create-edit.md), both design docs, relevant skills and current source/tests.

## Scope
Role-aware list, scope, validated discovery and totals, deadline grouping, stable pagination, existing composer and details, quick completion, scoped deletion/export, synthetic preview. No new schema.

## Out of scope
Board, inspector redesign, templates, workload aggregation, calendar. No unauthorized deployment, production data or unrelated changes.

## Acceptance criteria
- [ ] Admin creates task for eligible employee; employee self-assigned and cannot retrieve/assign another's tasks.
- [ ] Search, priority/status/due filters, sort, page reset, accurate scoped counts and deadline groups; preserve assigned_to/task_id and legacy API clients.
- [ ] Quick complete sends explicit status and 100%; invalid transitions and restricted roles blocked; mutations handle failures.
- [ ] Existing create/edit/delete/detail/export preserved where allowed; clear current-page selection/export; no stale responses.
- [ ] Development-only preview with synthetic data and role variants; responsive, keyboard, reduced motion and error states.
- [ ] Focused frontend/backend/HTTP/browser tests, CI and independent review recorded.

## Verification plan
Node 22; backend npm test; isolated MySQL RUN_DB_TESTS=1 for affected contracts; frontend npm ci, npm run build, strict scoped lint and baseline lint regression, focused Node and Playwright tests. Check 360/768/1440, keyboard, reduced motion, success/error and role variants. Revert focused change if needed; review migration rollback for CRM-041 separately.

## Evidence and review
- Baseline: dfa9e1fd10198f8c66944957721c22fb028d61aa
- Implementation revision: 7284e75c7445e9135f9cf1fbe6d9452dc407e5b7
- Local Node 22.16.0, TZ=Asia/Kolkata: backend node --test tests/task-workspace.test.js 4/4 PASS; frontend node --test tests/task-workspace.test.mjs 3/3 PASS. Reconstructed exact Git blobs verified with git hash-object (query d9c88537, test f9bd7b1f, frontend d8f31bf3, test fe47fa8b, existing roles ebc82f6b and tasks 1f530408). Full local checkout BLOCKED (GitHub DNS resolution); no meaningful red/green baseline executed.
- CI [46588831886](https://github.com/ThunderKhan/crm-vsph/actions/runs/46588831886), observed checkpoint:
  - Run npm run test:creation-release: SUCCESS (GitHub Actions run 46588831886)
  - Run npm run test:contact-workspace && npm run test:contact-preview && npm run test:contact-motion: SUCCESS (GitHub Actions run 46588831886)
  - Run npm run build: SUCCESS (GitHub Actions run 46588831886)
  - Run npm run lint:contact: SUCCESS (GitHub Actions run 46588831886)
  - Scoped Tasks lint: SUCCESS (GitHub Actions run 46588831886)
  - Full repository lint regression gate: SUCCESS (GitHub Actions run 46588831886)
  - Validate and generate Prisma client: SUCCESS (GitHub Actions run 46588831886)
  - Bootstrap empty MySQL using verified historical baseline: SUCCESS (GitHub Actions run 46588831886)
  - Reject a second bootstrap without modifying existing schema: SUCCESS (GitHub Actions run 46588831886)
  - Task HTTP workspace regression: IN_PROGRESS (GitHub Actions run 46588831886)
  - Full backend regression: PENDING (GitHub Actions run 46588831886)
  - Run npx playwright test --config=playwright.tasks.config.mjs: IN_PROGRESS (GitHub Actions run 46588831886)
  - Run npm run test:contact-browser: PENDING (GitHub Actions run 46588831886)
- Acceptance evidence: Source implements opt-in workspace query, bounded page/limit and scoped filtered summaries; role-aware list, deadline grouping and filters, task composer, quick complete, explicit current-page CSV, page-local deletion, synthetic preview and regression tests. Legacy list contract unchanged; inactive assignee rejection added. Scope review: no schema change; no CRM-040–042 implementation. Browser and isolated HTTP checks must be confirmed; visual acceptance and independent review pending. Assignee picker currently uses existing first-100 user lookup; workload/bulk expansion deferred to CRM-042. Existing full-page task detail preserved, inspector deferred to CRM-040. Group header counts are page-local, summary totals filtered full-dataset.
- Maintainer reported local verification/acceptance and authorized CRM-040 on 2026-12-01. This does not resolve the CI gate.
- Final observed CI 46588831886 at 7284e75: FAILURE. Tasks browser 3/4 PASS; manager filter timed out locating exact Status label. Projects 11/11, Opportunities 9/9, Accounts 8/8, Contacts 76/76 PASS. Backend job CANCELLED during task HTTP workspace regression; logs unavailable (404), no confirmed HTTP outcome. Full backend regression not run to completion.
- Corrective checkpoint: isolated Chromium reproduced implicit wrapping label including option text (exact Status matches 0 before, 1 after explicit aria-label; BLOCKED selected successfully). Explicit accessible name added to shared Filter; original failing assertion retained, added exact accessible names for all five filters. DB test only: bounded request/test timeouts for actionable diagnostics; cancellation cause unknown. Full app browser rerun and database tests pending; no runtime success claim. Local git ls-remote still fails DNS.
- CI [46593497399](https://github.com/ThunderKhan/crm-vsph/actions/runs/46593497399) at c112e9d: frontend SUCCESS including Tasks browser 4/4; backend CANCELLED after Task HTTP workspace regression stalled about 19 minutes. MySQL initialization, Prisma generation, safety guards and bootstrap passed. Cancelled job logs unavailable (404); root cause not confirmed.
- Corrective test/CI checkpoint: explicit Prisma connect; phase/request/cleanup checkpoints without credentials or identifiers; close HTTP connections and guarantee cleanup/disconnect attempts even on failure; 150-second OS-level watchdog with TERM then KILL, pipefail, immediate diagnostic artifact, bounded full-backend run. Original assertions retained. No application or schema changes. Local Node 22.16 reproduction confirms active HTTP connection blocks graceful server.close until closeAllConnections, and GNU timeout exits 124 for stuck Node process. This proves mitigation behavior, not the exact cause of the cancelled job. Isolated MySQL execution unavailable locally (GitHub DNS/no DB service); fresh CI required.
- CI [46596967083](https://github.com/ThunderKhan/crm-vsph/actions/runs/46596967083) at ffb154c: dedicated Tasks HTTP regression PASS; full-suite Tasks HTTP regression also PASS (all 15 HTTP responses and persistence assertions, server closure and Prisma disconnect logged). Projects, Opportunities, Accounts HTTP regressions PASS. Full backend suite 125/126 PASS; sole failure invitation-concurrency.db.test.js:10, concurrent invitation replacements, write conflict/deadlock at invitation.service.js:54, createInvitationLocked. No invitation/membership source or tests changed by this feature. Frontend Tasks browser/build/lint and other list suites PASS at observation; contact browser still running.
- Follow-up CI isolation: run the unchanged invitation concurrency test alone, then the same complete backend test glob with --test-concurrency=1. All DB tests remain enabled and the invitation test retains its internal Promise.all and Promise.allSettled concurrency. Hypothesis: competing test files sharing MySQL cause cross-tenant lock contention; isolated and serial outcomes will distinguish this from a reproducible invitation service defect. No production membership code changes, retries, skipped tests, or weakened assertions. Fresh CI needed; do not mark done.
- Final prerequisite: CI [46597539273](https://github.com/ThunderKhan/crm-vsph/actions/runs/46597539273) at 2b93ecc: both jobs SUCCESS, including all browser suites, scoped/full lint, build, isolated MySQL schema checks, all dedicated HTTP suites, isolated invitation concurrency and full backend suite. Maintainer accepted local workspace and authorized progression; prerequisite verified. Independent review remains pending for integrated release.
- Independent review: Pending (maintainer local acceptance received; separate review not observed)
- PR/integration: Pending

## Handoff
- Remaining work: Verify final CI result, actual local runtime/browser smoke and responsive visual acceptance, independent review; address findings on this branch.
- Next authorized action: Proceed with CRM-040 on same branch; reconcile upstream Campaigns integration before release.
- Updated: 2026-12-01
