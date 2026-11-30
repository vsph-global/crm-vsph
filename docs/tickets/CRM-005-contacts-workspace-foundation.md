# CRM-005 — Contacts workspace foundation

- Status: DONE
- Feature/spec: [Contacts listing](../contacts-list-redesign.md)
- Blocked by: None
- Owner/session: Contacts redesign implementation session
- Branch/base revision: feat/contacts-redesign / ee9acfaa78c38a218c47c9b30b69916b7d8140d4
- Risk: standard

Ticket identity: formerly CRM-003 on the listing branch; renumbered after upstream PR #10 allocated CRM-003/004 to readable links and email attachments. Historical CI links retain their original meaning.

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
- Fresh CI [46358507822](https://github.com/ThunderKhan/crm-vsph/actions/runs/46358507822) on `46bc2acc0d47d033ccd41ee69352457cbca8fd18`: frontend and backend jobs SUCCESS. Node workspace/list 17/17, preview 13/13, motion 9/9; Chromium 24/24; production build and strict contact lint PASS. Repository lint gate PASS (101 upstream findings, 101 current, no new per-file/rule/severity findings). Contact HTTP 1/1 and backend suite 65/65 PASS; Prisma, isolated MySQL bootstrap, rejection guards and schema parity PASS. User approved the visual design in prior feedback and confirmed CI. This supersedes prior runtime-pending entries for the checks executed by CI; local clone limitation still applies.
- Review accepted by requesting maintainer on 2026-11-30 (user stated they reviewed everything and explicitly authorized the next ticket). Prior pending review checklist was to inspect the [exact feature diff](https://github.com/ThunderKhan/crm-vsph/compare/b375a2974224c9e492bac54fbbd9f09ec0e6de2d...46bc2acc0d47d033ccd41ee69352457cbca8fd18), including live listing CRUD/address preservation, permissions, request races, failure/retry states and layout/action accessibility. Automated coverage and visual approval do not establish all acceptance criteria. No separate assistant reviewer was available; maintainer acceptance is user-reported, not independently witnessed. Unchecked manual criteria remain documented and should be included in final release verification.
- PR/integration: Pending

## Handoff
- Remaining work/blockers: No dependency blocker following explicit maintainer acceptance; release-level manual checks remain.
- Next authorized action: CRM-006.
- Updated: 2026-11-30

## Final stakeholder layout adjustment (2026-11-30)
User requested the Contacts listing use the existing shell background, without the extra padded white panel. Removed listing-only outer padding, panel fill/border/radius, header fill and horizontal toolbar/filter/footer inset; retained shared shell gutters, control and table-cell hit areas, row dividers and semantic hover/selection feedback. Added computed-style browser regression at 1440/768/360 CSS px. No changes to detail layout, routing, API, permission policy or dependencies. Fresh CI and stakeholder visual recheck pending; prior acceptance applies to pre-adjustment implementation.

## Approved visual refinement
Consolidated search/filter/sort, underline views with independently combinable due control, desktop select-all aligned to row checkboxes and single visible mobile equivalent, redistributed fixed-width data columns, next-first outreach with local short dates and full timestamp tooltips, keyboard-accessible full name/account/email tooltips, stronger control/text contrast, reduced-motion-aware filter expansion, chip exit and result reveal. No API, authorization, selection scope, shell or detail behavior changes. Fresh runtime CI and visual recheck pending. Prior flat-layout CI 46366866716 passed.

## Final four-point polish
User approved correction of the rendered equal-width column regression, sticky desktop table headers, spacing/placeholder/code typography, and relative follow-up dates. Replaced calculated col widths and redundant overrides with plain widths, allocated identity the remaining table space, retained fixed control columns and the mobile layout. Sticky header uses existing shell scroll container and exact grey surface. Codes remain independent of truncated designations. Relative labels use local calendar days and the existing server-authoritative due flag; exact dates and full timestamp tooltips retained. Added measured browser layout/scroll regression and date-boundary unit coverage. No new API, permissions, schema, dependency, or sorting changes. Previous CI 46367736666 passed; fresh CI/visual recheck pending.
