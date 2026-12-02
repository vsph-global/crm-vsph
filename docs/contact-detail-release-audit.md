# Contact detail redesign — integrated release audit (CRM-053)

Date: 2026-12-02. Branch: feat/contact-detail-redesign. Reviewed application SHA: `6710f871fc873a14b522be7bc5e5ac43a6edf555`. Upstream main: `e0db406997e64dcb601cb9bbac5ba4018eb180fd`. Maintainer authorized proceeding after successful CRM-052 CI; this is not explicit visual approval or merge authorization.

## Observed baseline verification

[CI run 46881377980](https://github.com/ThunderKhan/crm-vsph/actions/runs/46881377980) SUCCESS at reviewed SHA, both frontend and backend. Retrieved job conclusions and raw log counts: workspace 32/32, preview 28/28, motion 10/10, Chromium browser 88/88, isolated DB 1/1, full backend 146/146 = 305 passing tests. Node 22, locked install, Vite production build, strict contact ESLint, full repository lint regression gate (51 inherited findings, 51 current), Prisma generation/validation, disposable MySQL bootstrap and repeat-bootstrap rejection all passed. No unit skips. Superseded failed/cancelled runs are not counted as passes. Browser setup uses Playwright 1.56.1; existing runner installation can resolve unpinned transitive versions separately from the locked build. No claim of reproducible browser dependency resolution or full repository lint cleanliness.

## Complete source scope

Compared non-truncated recursive Git trees by blob SHA: upstream 4929 blobs, feature 4934 blobs; 21 changed paths at reviewed SHA, six commits ahead and zero behind. Nine application presentation/navigation files (ConDetailView, ActivityToolbar, ContactMotion, ContactProperties, contactMotionUtils, contactWorkspace.css, DashboardLive, dashboardLayout and Contacts), two development preview files, three frontend tests, one workflow and six documentation/ledger files. No backend, API controller, auth/session/module guard, Prisma schema/migration, manifests, lockfile, deployment configuration, or preview entrypoint changes. Current audit commit adds only documentation and a validation step to the existing workflow. No runtime source changes.

## Acceptance review

| Criterion | Evidence/status |
| --- | --- |
| Account-style layout | CRM-051 source: text identity, five live highlights, underlined Details default, Activity history and permission-filtered Opportunities; 300px desktop context sidebar, scoped exact #F8FAFC canvas. Flat panels and desktop geometry asserted. |
| Field preservation | Compared original/current ContactProperties: professional, communication, identity, address, campaign/project and pickup/drop bindings retained; original address selection semantics and safe URL helpers unchanged. DNC warning remains on all workspace views. Clipboard, links and grouped disclosure tests pass. |
| Workflow parity | Existing call/task/entry/email/template/attachment, relationship/opportunity handlers retained. Regression cases include failed write/retry, DNC opt-in, draft protection and record navigation. Dashboard activity destinations explicitly carry contact_view=activity; canonical redirect preserves query. Preview dashboard call link tested; live authenticated dashboard-to-contact navigation still needs manual smoke. |
| Permissions | Existing production ModuleGuard and server auth/entitlement/module middleware unchanged. CONTACTS action guards and linked opportunity VIEW/CREATE/EDIT guards retained. Contact controller includes opportunities only when VIEW granted, with tenant filters; sidebar task fetch/display gated. Denied deep-link and read-only tests pass. No new authorization policy or claim of exhaustive security certification. |
| Responsive/accessibility | Four widths 360/768/1440/1920 × three fixtures, actual column counts, sidebar placement, overflow, keyboard Home/End/arrow focus, reduced motion, mobile context action. All cases passed. Targeted regression coverage, not full WCAG certification. |
| Missing/failed history | Synthetic failure, empty state and retry recover in sidebar and timeline. No fabricated interaction values. |
| Preview isolation | Source: main.jsx DEV-gated dynamic imports; session.js and api.js require explicit DEV preview route and use in-memory adapters; no real API fallback. Browser synthetic API request assertion passed. Existing build success alone does not prove bundle exclusion. Added targeted post-build scan for unique fixture email/ID, fault injection string, restore control and preview-only text; new CI result pending. Scan is a focused marker check, not an exhaustive binary audit. |
| Manual visual acceptance | PENDING. Maintainer should compare populated Contact Details against existing Account Detail, check minimal/long, Activity/Opportunities and narrow viewport. See preview doc. |
| Independent review | PENDING. This is the implementer's integrated source audit, not a separate review. No local checkout/render available (previous GitHub DNS restriction); no independent reviewer invoked. |

## Known residual risks and non-goals

The 51 inherited lint findings and Vite large-chunk warning remain. Existing CSS contains historical selectors and scoped overrides; avoid unrelated cleanup in this release. Browser tests cover the specified widths in Chromium, not all devices, screen readers, ad-blocking configurations, live production data or transport. No backend contract/security behavior altered. Keep manual release smoke focused on authenticated route entry, real permitted data and existing outreach workflows using approved test records; never send unsolicited mail or mutate customer data as a smoke test.

## Release and rollback

- Confirm fresh full CI on the final branch revision including marker scan, and compare upstream again immediately before integration.
- Obtain maintainer visual acceptance and independent reviewer approval; resolve any findings before merge. Separate explicit authorization required for PR, integration and deployment.
- Feature is UI-only: no migration required by this diff. Existing deployment pipeline remains unchanged. After authorized squash merge, rollback via a reviewed revert of the squash commit on upstream and normal redeploy; before merge, retain main unchanged and revert only affected feature commits if necessary. No data rollback assumed or required by this UI diff.
- After authorized release, smoke login/permissions, contact list → Details, legacy canonical redirect, dashboard → Activity, fixed shell/mobile and account link; inspect deployed assets for preview isolation. Use approved test records for writes and email attachments. If material regression occurs, stop rollout and coordinate rollback.

Verdict: automated baseline green; integrated source audit recorded. Release approval NOT granted. Final marker-check CI, human visual acceptance, independent review and integration remain pending. Do not mark tickets DONE solely because tests pass.
