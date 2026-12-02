# CRM-048 — Multi-metric dashboard performance explorer

- Status: DRAFT
- Feature/spec: [dashboard-enhancement.md](../dashboard-enhancement.md)
- Blocked by: None after scope approval; flat implementation baseline already verified
- Owner/session: Unassigned
- Branch/base revision: proposed `feat/flat-interface-redesign` / `91505f0d832d8672a4b81a6a9299d3aff242091d`
- Risk: Standard

## Objective

Explore all four existing authorized KPI histories in one chart instead of adding more charts.

## Required reading

- [AGENTS.md](../../AGENTS.md), [ENGINEERING.md](../../ENGINEERING.md), [STATE.md](../../STATE.md)
- [Dashboard enhancement specification](../dashboard-enhancement.md), [Dashboard integration](../dashboard-redesign/INTEGRATION.md)
- Relevant interface-design, better-layout, React and regression skills; verify current code and permissions before editing.

## Scope

Metric selector and generalized existing chart data/labels; preserve KPI detail dialogs and historical date controls.

## Out of scope

Backend/API/schema or permission policy changes, new dependencies, contact detail or other module redesign, production data/deploy. Existing KPI definitions unchanged.

## Acceptance criteria

- [ ] Only authorized metrics selectable; safe fallback and no restricted values rendered
- [ ] Selected chart totals and grouped series reconcile exactly to selected KPI and equal prior window for 7/30/90/custom
- [ ] Axis, point/readout/peak/accessibility labels and data table match selection; chart focus/selection reset correctly
- [ ] Default Calls logged and existing drill-down behavior remain; snapshots unchanged; preview/live tests pass

## Verification plan

Model checks for per-metric aggregation and permission fallback, preview and mocked live range/metric switching, zero and restricted cases.
Use existing synthetic dev previews, model tests, mocked authenticated dashboard browser tests and dashboard release CI; test desktop/mobile, keyboard and reduced motion. Record actual outcomes at exact revision and preserve existing test coverage.

## Evidence and review

- Baseline: 91505f0d832d8672a4b81a6a9299d3aff242091d (planning audit only)
- Checks: NOT RUN — documentation planning only
- Acceptance evidence: Pending
- Independent review: Pending
- PR/integration evidence: Pending

## Handoff

- Remaining work/blockers: Maintainer approval of proposed scope and ticket breakdown; verify named prerequisites.
- Next authorized action: Obtain approval; do not implement DRAFT.
- Updated: 2026-12-02
