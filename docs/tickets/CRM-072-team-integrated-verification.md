# CRM-072 — Integrated responsive, motion and accessibility verification

- Status: IN_REVIEW
- Feature/spec: [Team workspace redesign](../team-workspace-redesign.md)
- Blocked by: CRM-068, CRM-069, CRM-070, CRM-071
- Owner/session: Team integrated QA session
- Branch/base revision: feat/team-workspace-redesign / 6edfa07933f978a9a497b13ff76226528ee0ea49
- Risk: Standard

## Objective
Integrated responsive, motion and accessibility verification as an independently verifiable outcome.

## Required reading
- [AGENTS.md](../../AGENTS.md), [ENGINEERING.md](../../ENGINEERING.md), [STATE.md](../../STATE.md), [PRODUCT.md](../../PRODUCT.md), [DESIGN.md](../../DESIGN.md), [CRM design](../../frontend/DESIGN.md)
- [Specification](../team-workspace-redesign.md), relevant implementation and tests; task-relevant skills per AGENTS.

## Scope
Browser widths, keyboard, reduced motion, focus, long records, failure states, production fixture exclusion and unrelated route regressions; inspect screenshots.

## Out of scope
No unrelated routes, API/schema changes, live email, production data or deployment. 

## Acceptance criteria
- [x] Viewport matrix 1440x900, 1280x800, 768x1024, 390x844, 320x844 and 720x450 effective narrow viewport proxy; actual browser zoom remains manual.
- [x] Keyboard search, menu, modal actions, focus trap and return, live retry status and reduced-motion styles checked.
- [x] Long record actually visible in screenshot; contained directory/table/dialog overflow verified; permission and status regressions retained.
- [x] CI fixture exclusion and full browser/backend regression gates retained; screenshot evidence inspected.
- [x] Actual screen-reader/browser zoom and independent acceptance explicitly recorded as pending if unavailable.

## Verification plan
Node 22, focused frontend tests, scoped lint, production build and fixture exclusion, Playwright synthetic preview, existing full frontend checks and backend CI. Inspect screenshots; no production writes. Rollback by scoped revert.

## Evidence and review
- Baseline: 6edfa07933f978a9a497b13ff76226528ee0ea49
- Dependency: CRM-071 corrective CI 47181858392 SUCCESS; maintainer authorized CRM-072.
- Prior screenshot audit: downloaded artifact 15764530351 from CI 47181858392 and inspected all 12 PNGs (desktop directory/work, mobile/narrow directory/work/access, invite draft/receipt, lifecycle menu/confirmation/error). Flat canvas consistent in captured states; lifecycle dialogs appeared excessively tall; long-record screenshot did not actually show the long record. Fixed Team-scoped compact dialog sizing and explicit long-record screenshot capture. Source audit also found retry clears error without loading, potentially showing false empty state; added retry lock/loading announcement/focus. Improved self label contrast and hid decorative initials. No change to permission contracts or non-Team routes.
- Verified [CI 47185095359](https://github.com/ThunderKhan/crm-vsph/actions/runs/47185095359) at 5d2d3d8: SUCCESS, both jobs. Focused 15/15; full frontend unit 209/209; Team browser 18/18, contact 88/88, record detail 34/34; backend 160/160; build, fixture exclusion, lint and populated migration gates passed. Downloaded visual artifact 15763728546 (32 PNGs) and inspected contact sheets for all images; compact confirmation and long-record capture verified visually. Narrow Work table retained horizontal comparison; visible scroll cue added in CRM-073.
- Skills: better-accessibility, better-layout, better-motion. Actual screen-reader, native browser zoom and non-Chromium coverage remain pending; viewport proxy is not a native zoom test.
- Acceptance evidence: Pending
- Independent review: Pending
- PR/integration evidence: Pending

## Handoff
- Next authorized action: Maintainer authorized CRM-073 after successful CI; formal independent review and manual acceptance remain pending.
- Updated: 2026-12-04
