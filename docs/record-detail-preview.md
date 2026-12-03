# Unified record detail preview

From feature branch with Node 22: `cd frontend; npm ci; npm run dev`. Opportunity details: http://localhost:5173/dev/opportunities-preview?clean=1&opportunity_id=preview-opportunity-1 . Append `&readonly=1` for restricted access; use `opportunity_id=missing` for missing record. Existing synthetic adapter; no live API or writes. Compare with Contact Details at 360/768/1440/1920; inspect action alignment, field groups, tabs, sidebar, single scroll and long labels. Runtime not verified in connector session.

## Projects
http://localhost:5173/dev/projects-preview?clean=1&project_id=preview-project-1 — Atlas (active). Record 4 inactive; record 28 has missing type/date/status; unknown ID shows unavailable with return breadcrumb. Append `&readonly=1` for restricted role. Verify existing Edit Project/New Task dialogs open and cancel without writes, Activity and menu keyboard/focus, four highlights and 300px sidebar at desktop. Same synthetic adapter; runtime acceptance pending.

## Campaigns
http://localhost:5173/dev/campaigns-preview?clean=1 — select Enterprise outreach for 2 contacts / 3 total opportunities; AMC has zero; Service introduction has no owner. Append `&relationships=unavailable` or `&readonly=1` for count states. Open and cancel Edit Campaign and New Contact without writes; test all visible tabs, back breadcrumb, 360/768/1440/1920 and email-history/list return. No live delivery. Campaign detail selection remains local, not a new deep link. Runtime acceptance pending.

## Integrated stress cases (CRM-057)
Append `&recordState=long`, `&recordState=minimal`, `&recordState=error` or `&recordState=loading` to the three record 1 preview URLs above (for campaigns, select Enterprise outreach). Error is one-shot: Retry for Opportunity, back and reopen for Project/Campaign. Loading is controlled by the development-only browser event `window.dispatchEvent(new Event("record-detail-preview-release"))`. Capture 360/768/1440/1920 screenshots and check scroll, focus, long wrapping, missing values, and read-only roles. CI uploads record-detail-visual-evidence; manual acceptance remains outstanding.

## Verified evidence
Integrated [CI 47068948695](https://github.com/ThunderKhan/crm-vsph/actions/runs/47068948695) at `2a97f7a` passed all 452 tests; [artifact](https://github.com/ThunderKhan/crm-vsph/actions/runs/47068948695/artifacts/15702355006) contains 15 stress/minimal screenshots inspected by the implementer. See [release audit](record-detail-release-audit.md). Normal-record maintainer visual acceptance remains pending.
