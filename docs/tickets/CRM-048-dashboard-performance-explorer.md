# CRM-048 — Multi-metric dashboard performance explorer

- Status: IN_REVIEW
- Feature/spec: [dashboard-enhancement.md](../dashboard-enhancement.md)
- Blocked by: None — user approved scope and prior flat CI passed
- Owner/session: ChatGPT
- Branch/base revision: `feat/flat-interface-redesign` / `0afad4eba6851466f1a4a0dc0f02f1714b5f5a84`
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
- Checks: NOT RUN — Node 22.16.0 available, but git ls-remote failed with Could not resolve host: github.com. New model/preview/live tests authored before implementation edits; red/green runner not available locally. CI and maintainer preview pending.
- Acceptance evidence: source implementation and regression assertions authored; runtime criteria remain unchecked. Default calls series contract retained; all four chart series share KPI aggregation; native select lists authorized metrics only; chart selection key includes metric and range.
- Independent review: Pending
- PR/integration evidence: Pending

## Handoff

- Remaining work/blockers: Verify exact branch CI, rendered preview and independent review.
- Next authorized action: Review populated admin/employee and restricted previews, confirm CI; advance CRM-049 only after verification.
- Updated: 2026-12-02
