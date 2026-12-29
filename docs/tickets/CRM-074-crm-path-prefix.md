# CRM-074 — CRM path-prefix readiness

- Status: IN_REVIEW
- Feature/spec: [CRM path migration](../crm-path-migration.md), authorized unified portal proposal (Phase 2)
- Blocked by: None for code readiness; actual gateway/deployment separately authorized
- Owner/session: Ayan Khan / JARVIS-assisted implementation
- Branch/base revision: feat/crm-path-prefix / 7f2643a9ae226830926ef6859f2b13855966c741
- Risk: High (routing, auth and compatibility)

## Objective

Keep standalone CRM working and prepare an independently built application for lowercase `/crm/*` on the future shared origin, without replacing CRM's authentication or changing backend API contracts.

## Scope and acceptance

- [x] Root and prefixed production builds load correct assets and direct/deep routes; router navigation stays within its configured base.
- [x] Prefix API requests go through `/crm/api/*`; gateway strips only `/crm`, preserving all request details. Legacy API routes are not redirected.
- [x] Invitation and account welcome URLs support the explicit CRM path; CORS uses browser origins without paths.
- [x] CRM logout removes its own session and user-specific preferences, not unrelated origin storage. Existing auth, entitlements, tenant/action checks and signed integration requests stay authoritative.
- [x] Isolated tests, build/lint, browser/proxy fixture, independent review and limitations recorded.

## Non-goals

Portal and LMS implementation, SSO, new schema or tenant policy, production gateway/origin protection, DNS/deploy, upstream changes, PR or merge.

## Required reading and verification

AGENTS.md, ENGINEERING.md, STATE.md, proposal, existing routes/API client, invitation/auth tests, Vite build and browser tests. Compare both modes, exact old endpoints and rejected routes; use synthetic local data only.

## Evidence and handoff

Baseline production build with VITE_BASE_PATH=/crm/ still emitted root /assets and /favicon; expected prefixed paths. Node 22.24.0, checksum-verified official binary; locked npm ci both apps. No manifest/lockfile edits.

- PASS: backend Prisma generate and validate; complete backend test suite 155 passed, 13 DB-dependent skips (no isolated MariaDB in this environment). No live database/mail integration.
- PASS: frontend creation-release 212/212; strict creation-release lint. Full lint baseline comparison 43 inherited findings / 43 current; no new per-file/rule/severity findings.
- PASS: Playwright 1.56.1 with its pinned Chromium; existing standalone login suite 15/15 and dual-production-build prefix/proxy suite 5/5, including old /V2/login, invite token preservation, org and platform login/logout, independent storage keys, actual asset MIME/refresh, raw signed request headers/body, PATCH/query, OPTIONS, fake 401/403, and missing/reserved routes. Fake backend verifies transport, not actual tenant database authorization.
- PASS: prefixed and root production builds (browser fixture builds exact restored lockfile dependencies). Vite's existing large-chunk warning remains.
- Independent review: API, runner, state, gateway and CLI reviewers inspected actual diff and approved scope; addressed feedback on invalid-link preflight and case-insensitive legacy login compatibility. No auth middleware, schema, HMAC, LMS, portal or production config changes.

Remaining release gates: real isolated database-dependent checks, full gateway/origin authorization pilot and maintainer acceptance. Do not mark DONE before integration. Source readiness was branch-only; the later authorized path-only pilot is recorded below.

### Separately authorized path-only release

The exact [edge module, config, tests and release runbook](../../deploy/crm-prefix/README.md) are retained in this feature branch. Worker version 810cee2a-d404-4de1-9d6c-445994aa5185 serves /crm plus the fixed /api proxy; 21 read-only live HTTP checks passed, root/legacy/LMS/apex and Pages/DNS unchanged. Four local Worker tests passed. The backend still runs the existing upstream revision with root invite links. Authenticated production and real DB/portal grant acceptance remain pending; no PR, upstream/main change, or additional deployment in this source-persistence step.

### Follow-up transition candidate

Approved source-only candidate: 307 GET/HEAD redirects from the explicitly listed legacy UI paths and a lightweight no-store temporary root coming-soon page with an existing CRM link. Tests: 7/7 local Worker suites, including red-before/green-after legacy read and root tests. Original built artifact bytes and API/static proxy behavior unchanged. [Route inventory and rollback](../../deploy/crm-prefix/README.md). This commit itself does not activate routes or implement portal authentication, LMS, or backend changes.
