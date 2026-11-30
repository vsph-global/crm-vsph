# CRM-002 — Login experience redesign

- Status: IN_REVIEW (implementation on branch; runtime verification and independent review pending)
- Feature/spec: approved Concept A, architectural brand split (30 November 2026)
- Blocked by: local build, browser and independent review evidence before DONE
- Owner/session: ChatGPT implementation session
- Branch/base revision: feat/login-redesign / c5a14277df2b7166f642de0e16ebebee3d6ef27e
- Risk: standard UI, authentication-sensitive

## Objective

Replace promotional clutter with a restrained, recognizable VSPH authentication gateway on the actual React/Vite route.

## Required reading

AGENTS.md, ENGINEERING.md, STATE.md, PRODUCT.md, DESIGN.md, frontend/DESIGN.md, frontend/src/index.css and ticket workflow. Skills: interface-design, impeccable (shape, operate, craft-floor), better-layout and verification-before-completion.

## Scope

60:40 desktop split with form first, authentic dark logo, white form surface, inset navy panel with static progress-line SVG and official headline. Mobile hides decorative panel. Refine controls, focus, loading, password visibility and accessible errors. Reuse tokens; preserve route and backend contracts, session keys, response-driven navigation, invite path and legacy aliases. HTTP error copy now distinguishes rejected credentials, access denial, throttling and connection failure without exposing raw HTTP error details.

## Microinteraction follow-up (30 November 2026)

Explicitly requested on the same branch. Keep Concept A and authentication contracts. Add interruptible password icon transitions, focused field label feedback, contextual Caps Lock warning, stable submit label and indicator, pointer-capability-gated hover feedback, and a brief inline error entrance. Use CSS only for motion, no new dependencies, no page entrance or looping decorative artwork, no artificial authentication delay. Reduced motion disables all new transforms, transitions and animations. Additional browser cases cover rapid visibility reversal, geometry, focus, Caps Lock and reduced motion. Skills consulted: better-motion (including icon-transitions and transitions references), emil-design-eng, animation-performance, verification-before-completion.

- [ ] Execute motion regression cases, inspect default/hover/focus/pressed/loading/error and reduced-motion behavior, including rapid reversal and narrow mobile. Browser verification pending.
- Source verification: unchanged handleLogin function, no route, API, session or dependency changes. Runtime verification NOT RUN: fresh git ls-remote failed with "Could not resolve host: github.com" in the execution environment.

## UX-hardening follow-up (30 November 2026)

Authorized on the same branch as a single commit. Keep existing brand artwork, logo and composition intact. Inline accessible field validation, username/current-password autofill semantics and submission from actual form values; preserve exact password whitespace. Reserve server-feedback space below the form, preserve credentials after recoverable failures, differentiate 400/401/403/404/429/5xx, network and timeout states. Abort stalled sign-in after 20 seconds and abort on route unmount; no automatic retry. Optional abort signal for API POST is additive; other callers unchanged. Adjust short-viewport spacing and collapse tablet layout below 900px; maintain normal scrolling and forced-colors focus. Existing-session redirects, password recovery and authentication security policy are separate decisions; do not infer validity from localStorage.

- [ ] Run expanded browser regression suite, render 320/390/768/1366/1440 sizes, inspect real autofill, zoom, keyboard, screen reader, forced colors and error layout. Manual/runtime verification pending.
- Source checks: session writes and role redirects preserved; same login endpoint and payload fields; artwork and route unchanged. Build/lint/browser NOT RUN — fresh git ls-remote failed: Could not resolve host: github.com. No completion or production clearance.
- Guidance consulted: impeccable harden/craft-floor, accessibility and verification-before-completion; existing design and engineering rules.

## Hirael-inspired composition revision (30 November 2026)

User reviewed the local screenshot and approved adapting the supplied Hirael Login 03 reference. This supersedes the previous 60:40 navy-right layout and static angular background. Equal-width desktop columns, light VSPH-toned flowing artwork on the left, grouped original logo and live authentication form on the right, aligned help text and reserved feedback space below it. Mobile retains the same logo and form and hides the artwork below 900px. Preserve the original logo asset and official brand message. Adapt supplied MIT path geometry with attribution and license notice in source. Use finite 3.6-second CSS highlight animation (static under reduced motion) instead of the reference's perpetual animation; no new dependency, fake GitHub login, testimonial, or placeholder links. Existing authentication handler and API remain unchanged.

- [ ] Verify rendered desktop/mobile layout, contrast and motion, and run existing login regression suite plus the new layout case.
- Source verification: form changes limited to help/error placement; authentication handler and API untouched. Runtime checks NOT RUN: git ls-remote failed (Could not resolve host: github.com) on this session. Independent review pending.
- Guidance: better-layout, impeccable craft-floor, better-motion, verification-before-completion.

## Engineering and anti-slop audit (30 November 2026)

Audited current Hirael-inspired source, design tokens, AGENTS/ENGINEERING, authentication controller/middleware, Prisma schema, session/password helpers, entitlement service, invitation and central platform contracts, and existing regression tests. Applied anti-ui-slop audit/craft, impeccable operate, code-review-excellence, accessibility and framework security guidance.

Corrections: remove decorative entrance animation (keep artwork/approved composition), use 16px supporting form copy, suppress disabled toggle hover, reserve action blue for controls rather than passive brand copy. Validate successful login response before writing session metadata/token; reject missing identity/grants; do not send stale bearer to login; report missing API configuration and malformed API responses accurately; preserve HTTP error status when parsing fails. Backend rejects non-string/absent credentials before database access and sets Cache-Control: no-store on login controller responses. No new dependency, schema or migration.

Evidence: executed 10 pure response-guard input checks in connector JavaScript runtime before committing the identical function source; expanded Node unit, Playwright and backend HTTP tests written but not executed as repository suites. Fresh git ls-remote in local execution environment failed with Could not resolve host: github.com. Browser/render, full build/lint, DB integration and independent review NOT RUN.

Integration: existing POST /api/auth/login, user/tenant/entitlement records, scrypt password verification, signed bearer sessions and invite acceptance already implement the required workflow. No new DB wiring required. docs/INTEGRATION_CONTRACT.md records central platform end-to-end verification pending external base URL/shared secret/field confirmation; actual live state not verified. Do not send test requests to production or create data. Before release, verify VITE_API_URL, CORS_ORIGINS, signing secret presence, isolated DB fixture auth, invitations and entitlement transitions.

Inherited security risks requiring dedicated high-risk review: distinguishable unauthenticated login responses (account enumeration), no app-level login throttle visible in inspected server/router (edge protection/proxy topology unknown), legacy plaintext upgrade path, bearer in localStorage (XSS exposure). Do not alter these policies in a UI ticket without a separately reviewed threat model, compatibility and regression plan.

## Out of scope

Backend, auth protocol, authorization, onboarding, dependency upgrades, global design changes, deployment, merge and unrelated dashboard work.

## Acceptance criteria

- [x] Source implements approved composition in live route components; no standalone prototype.
- [x] Source preserves login endpoint, payload, session keys and response-role redirects.
- [x] Source provides labeled fields, autocomplete, 44px password toggle, loading, alert, reduced-motion styles and responsive layout.
- [ ] Render and inspect desktop, 320px mobile, zoom, keyboard and error/loading states; verify contrast.
- [ ] Build, lint and login browser tests pass; verify real authentication on isolated local fixtures, including client and platform roles, invitation and negative cases.
- [ ] Independent review resolved and maintainer acceptance/integration recorded.

## Verification plan

From frontend: npm ci; npm run build; npm run lint; install Playwright using the existing CI no-save/no-lock approach if unavailable; npx playwright install chromium; npx playwright test --config=playwright.login.config.mjs. Capture desktop/mobile screenshots of the real route. Use isolated backend fixtures for authentication and never production credentials. Compare baseline failures; do not modify unrelated code. Rollback by reverting this focused branch change.

## Evidence and review

- Baseline: c5a14277df2b7166f642de0e16ebebee3d6ef27e (fork and upstream main matched).
- Implementation: this commit on feat/login-redesign; inspect Git for exact revision.
- Source contract inspection: endpoint, payload, session fields, navigation preserved; route file unchanged.
- Build/lint/browser/backend runtime: NOT RUN — execution environment cannot resolve GitHub or obtain the private checkout; connector only.
- Independent review: Pending. No production clearance.

## Handoff

Next authorized action: fetch branch locally, execute verification and inspect rendered page; review before any merge or deployment. Updated: 2026-11-30.
