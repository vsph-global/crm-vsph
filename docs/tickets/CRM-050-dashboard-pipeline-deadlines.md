# CRM-050 — Pipeline clarity and closing-soon actions

- Status: BLOCKED
- Feature/spec: [dashboard-enhancement.md](../dashboard-enhancement.md)
- Blocked by: CRM-049 verification (shared attention strip integration)
- Owner/session: Unassigned
- Branch/base revision: proposed `feat/flat-interface-redesign` / `91505f0d832d8672a4b81a6a9299d3aff242091d`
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
- Checks: NOT RUN — documentation planning only
- Acceptance evidence: Pending
- Independent review: Pending
- PR/integration evidence: Pending

## Handoff

- Remaining work/blockers: Scope approved; verify named prerequisites and current branch before claiming.
- Next authorized action: Claim when READY and preceding verification is recorded.
- Updated: 2026-12-02
