# CRM-050 — Pipeline clarity and closing-soon actions

- Status: IN_REVIEW
- Feature/spec: [dashboard-enhancement.md](../dashboard-enhancement.md)
- Blocked by: None — CRM-049 CI verified at f81d588
- Owner/session: ChatGPT
- Branch/base revision: `feat/flat-interface-redesign` / `f81d58820d768cb46f5699c824759d5ee1a9d7ae`
- Risk: Standard

## Objective

Make open-stage distribution and deadlines actionable without misrepresenting limited opportunity preview.

## Required reading

- [AGENTS.md](../../AGENTS.md), [ENGINEERING.md](../../ENGINEERING.md), [STATE.md](../../STATE.md)
- [Dashboard enhancement specification](../dashboard-enhancement.md), [Dashboard integration](../dashboard-redesign/INTEGRATION.md)
- Relevant interface-design, better-layout, React and regression skills; verify current code and permissions before editing.

## Scope

Keep donut and existing table; explicit snapshot and preview limits; closing-soon filter, stage selection, clear state and authorized module navigation.

## Out of scope

Backend/API/schema or permission policy changes, new dependencies, contact detail or other module redesign, production data/deploy. Existing KPI definitions unchanged.

## Acceptance criteria

- [ ] Stage counts/percentages reflect complete authorized open pipeline; preview clearly labeled earliest five
- [ ] Exact urgentCount remains independent of preview limit; closing-soon action filters available preview and focuses section
- [ ] Stage and urgent filters compose/reset with truthful empty state, no unsupported full-cohort claims
- [ ] Permissions, table columns and record links preserved; snapshots independent of reporting period; responsive and keyboard checks pass

## Verification plan

Synthetic cases with more urgent records than five, absent stage in preview, unassigned, zero, restricted and combined filters; existing model and browser regressions.
Use existing synthetic dev previews, model tests, mocked authenticated dashboard browser tests and dashboard release CI; test desktop/mobile, keyboard and reduced motion. Record actual outcomes at exact revision and preserve existing test coverage.

## Evidence and review

- Baseline: 91505f0d832d8672a4b81a6a9299d3aff242091d (planning audit only)
- Checks: NOT RUN locally — checkout remains unavailable in current execution environment. Model, preview and mocked-live tests authored before implementation edits; red/green execution pending CI.
- Acceptance evidence: source and regression assertions authored; runtime criteria unchecked. Exact server count distinct from bounded five-record preview, combined stage/urgency filters and focus on heading; synthetic 7 urgent / 5 returned fixture with unassigned stage outside preview.
- Independent review: Pending
- PR/integration evidence: Pending

## Handoff

- Remaining work/blockers: CI, visual acceptance and independent review pending.
- Next authorized action: Verify latest CI and populated deadline preview; then refresh CRM-047 final integrated review.
- Updated: 2026-12-02
