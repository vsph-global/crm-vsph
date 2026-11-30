# CRM-003 — Contacts workspace foundation

- Status: IN_PROGRESS
- Feature/spec: [Contacts listing](../contacts-list-redesign.md)
- Blocked by: None
- Owner/session: Contacts redesign implementation session
- Branch/base revision: feat/contacts-redesign / ee9acfaa78c38a218c47c9b30b69916b7d8140d4
- Risk: standard

## Objective
Contacts workspace foundation for BDEs managing customer outreach.

## Required reading
- [AGENTS.md](../../AGENTS.md)
- [ENGINEERING.md](../../ENGINEERING.md)
- [STATE.md](../../STATE.md)
- [Contacts listing specification](../contacts-list-redesign.md)
- [Contact acceptance](../../log/contact-workspace-bde-acceptance.md)

## Scope
Replace listing layout only, retain API and contact deep links, permission-aware creation/edit/delete, page-level search and pagination, responsive rows and motion. Fetch full contact before editing to retain addresses.

## Out of scope
Global shell, contact details redesign, role-policy changes, new dependencies and production deployment.

## Acceptance criteria
- [ ] No clipped actions or overlapping columns at desktop; narrow layout keeps data accessible.
- [ ] Existing contact details navigation, account links and CRUD preserved.
- [ ] Search resets pagination; stale responses cannot overwrite current results.
- [ ] Loading, empty, error and retry are distinct; keyboard and reduced-motion checks pass.

## Verification plan
Run frontend npm run lint:contact, npm run build, npm run test:contact-workspace, npm run test:contact-preview, npm run test:contact-motion and npm run test:contact-browser. Run relevant new tests and backend tests for API changes. Inspect isolated synthetic records at 360/768/1440px, keyboard navigation, reduced motion and denied actions.

## Evidence and review
- Baseline: ee9acfaa78c38a218c47c9b30b69916b7d8140d4
- Checks: Node 22.16.0 isolated harness, node --test tests/contact-list.test.mjs: PASS (4/4). Both source and test git hash-object values matched committed blobs ae36fb9f43f6ac55e1e93c09a20470cde26bb844 and 6da5593d7e3d200aecd6c475e59c256068022b86. Full Vite build, lint, existing regression and browser checks: NOT RUN (local git cannot resolve github.com).
- Synchronization: Upstream PR #9 at `b375a2974224c9e492bac54fbbd9f09ec0e6de2d` integrated; dashboard shell changes preserved. User approved visual design and checkbox motion on 2026-11-30; runtime gates remain pending.
- Acceptance evidence: Initial listing committed; development-only `/dev/contacts-preview` reuses the actual listing and V2 shell with 28 synthetic contacts and an in-memory API. Existing detail preview remains separate. Preview fixture and browser regression added; execution pending. User visual feedback: oversized checkboxes and redundant idle toolbar labels. Scoped reset of inherited global input padding/min-height, 16px checkbox with 36×44px label target, simpler search and header copy; responsive selection regression added, not run. Follow-up user motion feedback: CSS-only square-to-circle checked-state transition, press compression, delayed tick reveal and distinct mixed-state dash. Native checkbox state stays immediate; reduced motion disables transitions. Browser regression added for checked, mixed, rapid reversal and reduced-motion behavior; not run.
- Post-sync source review: saved relationship changes and explicit do-not-call preference writes now notify the existing parent refresh callback (no detail layout changes); relationship refresh browser regression authored. Listing unit tests rerun on exact committed blobs with Node 22.16.0: 4/4 PASS. Local clone still blocked by DNS. Existing scoped contact validation now also targets this feature branch and its contact model script runs listing tests; CI results pending.
- CI [46357882021](https://github.com/ThunderKhan/crm-vsph/actions/runs/46357882021) at `da86328ce894240ea575e0d3d213f6c6b0f1ecf4`: 17/17 workspace/list, 13/13 preview, 9/9 motion Node tests; Vite production build PASS; strict contact ESLint PASS; Chromium browser 24/24 PASS; backend contact HTTP 1/1 and full backend 65/65 PASS, isolated MySQL bootstrap/guard/schema checks PASS. Overall FAIL solely on full-repository lint regression against historical f6f88fb: 135 baseline findings, 101 current; two flagged react-hooks/set-state-in-effect errors in CampaignEmailComposer.jsx and CampaignEmailHistory.jsx. Both files are byte-identical to synced upstream b375a2974224c9e492bac54fbbd9f09ec0e6de2d (blobs 7c058d5dd765c866632e2999ee273f55173ec527 and 957d610afab53f0b2570e58b545f35fe3e00736c); ESLint config, lockfile and comparison script also identical. Corrected listing-branch baseline to pinned upstream b375a2974224c9e492bac54fbbd9f09ec0e6de2d, retaining original baseline for other branches, ancestor assertion and unchanged comparator/rules/strict lint. Campaign debt remains unresolved and out of scope. Fresh CI pending; no independent review claimed.
- Independent review: Pending
- PR/integration: Pending

## Handoff
- Remaining work/blockers: Fresh CI after baseline correction; manual QA for remaining acceptance criteria and independent review. CRM-004 remains blocked until foundation dependency verified.
- Next authorized action: Verify foundation and resolve regressions.
- Updated: 2026-11-30
