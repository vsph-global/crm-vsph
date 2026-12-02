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

- [x] Stage counts/percentages reflect complete authorized open pipeline; preview clearly labeled earliest five
- [x] Exact urgentCount remains independent of preview limit; closing-soon action filters available preview and focuses section
- [x] Stage and urgent filters compose/reset with truthful empty state, no unsupported full-cohort claims
- [x] Permissions, table columns and record links preserved; snapshots independent of reporting period; responsive and keyboard checks pass

## Verification plan

Synthetic cases with more urgent records than five, absent stage in preview, unassigned, zero, restricted and combined filters; existing model and browser regressions.
Use existing synthetic dev previews, model tests, mocked authenticated dashboard browser tests and dashboard release CI; test desktop/mobile, keyboard and reduced motion. Record actual outcomes at exact revision and preserve existing test coverage.

## Evidence and review

- Baseline: 91505f0d832d8672a4b81a6a9299d3aff242091d (planning audit only)
- Checks: NOT RUN locally — checkout remains unavailable in current execution environment. Model, preview and mocked-live tests authored before implementation edits; local red/green execution unavailable; subsequent CI succeeded.
- Acceptance evidence: source and regression assertions authored; automated criteria verified by CI. Exact server count distinct from bounded five-record preview, combined stage/urgency filters and focus on heading; synthetic 7 urgent / 5 returned fixture with unassigned stage outside preview.
- Automated verification: [CI 46844057516](https://github.com/ThunderKhan/crm-vsph/actions/runs/46844057516) SUCCESS at `cc964167b05e967a73450a89d415163317f29269`: frontend and backend jobs succeeded. Verified individual job/step conclusions for locked install/build, dashboard/contact/login model and browser regression, strict scoped lint, dashboard preview bundle isolation, Prisma validation/build, isolated MySQL bootstrap/migration repeat/schema parity, authenticated dashboard DB/HTTP integration and existing backend regression. Failure-artifact upload skipped as expected. Exact test counts and raw logs not retrieved.
- Independent review: Pending; user authorized progression, but explicit enhanced preview acceptance is not recorded.
- PR/integration evidence: Pending

## Handoff

- Remaining work/blockers: CI gate satisfied; visual acceptance and independent review pending.
- Next authorized action: CRM-047 authorized; obtain enhanced preview acceptance and independent review before integration.
- Updated: 2026-12-02
