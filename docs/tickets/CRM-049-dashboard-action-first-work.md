# CRM-049 — Action-first dashboard work queue

- Status: IN_REVIEW
- Feature/spec: [dashboard-enhancement.md](../dashboard-enhancement.md)
- Blocked by: None — scope approved; sequential execution after CRM-048 verification
- Owner/session: ChatGPT
- Branch/base revision: `feat/flat-interface-redesign` / `a979b06c3b90dea3222e1b35b87b3159113c367c`
- Risk: Standard

## Objective

Surface actionable current work above historical analytics and make long queues manageable.

## Required reading

- [AGENTS.md](../../AGENTS.md), [ENGINEERING.md](../../ENGINEERING.md), [STATE.md](../../STATE.md)
- [Dashboard enhancement specification](../dashboard-enhancement.md), [Dashboard integration](../dashboard-redesign/INTEGRATION.md)
- Relevant interface-design, better-layout, React and regression skills; verify current code and permissions before editing.

## Scope

Move attention strip without duplication; prioritize and disclose queue rows using authorized existing fields, preserve all writes and navigation.

## Out of scope

Backend/API/schema or permission policy changes, new dependencies, contact detail or other module redesign, production data/deploy. Existing KPI definitions unchanged.

## Acceptance criteria

- [x] Current work labeled separately from historical reporting; overdue/high counts remain separate and accurate
- [x] Stable priority ordering, original order within bucket; initial five and disclosure count accurate under filters
- [x] Keyboard-accessible attention actions focus correct queue/filter; completion/reopen and focus/error handling unchanged
- [x] Read-only/restricted/empty and large queue scenarios pass; generic module links do not imply cohort parity

## Verification plan

Pure ordering/filter/disclosure checks and preview/live browser tests for overlap, future high priority, completion, keyboard and scope.
Use existing synthetic dev previews, model tests, mocked authenticated dashboard browser tests and dashboard release CI; test desktop/mobile, keyboard and reduced motion. Record actual outcomes at exact revision and preserve existing test coverage.

## Evidence and review

- Baseline: 91505f0d832d8672a4b81a6a9299d3aff242091d (planning audit only)
- Checks: NOT RUN locally — Node 22.16.0 available, fresh git ls-remote failed DNS. Model/preview/live assertions authored before source edits; actual red/green unavailable. Branch CI and visual review pending.
- Acceptance evidence: source authored, criteria unchecked pending CI. Stable bucket sorting and 5-row incremental disclosure; overlapping attention counts moved above reporting; generic Tasks link; long synthetic queue case; focus fallback when completion leaves visible rows.
- Automated verification: CI [46841581412](https://github.com/ThunderKhan/crm-vsph/actions/runs/46841581412) SUCCESS at `f81d58820d768cb46f5699c824759d5ee1a9d7ae`: frontend/backend jobs and build, scoped lint, model/browser regression and isolated DB integration steps verified green; user authorized progression. Visual acceptance of enhancement not explicitly reported.
- Independent review: Pending
- PR/integration evidence: Pending

## Handoff

- Remaining work/blockers: CRM-049 CI gate satisfied; visual acceptance and independent review pending.
- Next authorized action: CRM-050 authorized; retain final visual and independent review gates.
- Updated: 2026-12-02
