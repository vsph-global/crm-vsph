# CRM-049 — Action-first dashboard work queue

- Status: READY
- Feature/spec: [dashboard-enhancement.md](../dashboard-enhancement.md)
- Blocked by: None — scope approved; sequential execution after CRM-048 verification
- Owner/session: Unassigned
- Branch/base revision: proposed `feat/flat-interface-redesign` / `91505f0d832d8672a4b81a6a9299d3aff242091d`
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

- [ ] Current work labeled separately from historical reporting; overdue/high counts remain separate and accurate
- [ ] Stable priority ordering, original order within bucket; initial five and disclosure count accurate under filters
- [ ] Keyboard-accessible attention actions focus correct queue/filter; completion/reopen and focus/error handling unchanged
- [ ] Read-only/restricted/empty and large queue scenarios pass; generic module links do not imply cohort parity

## Verification plan

Pure ordering/filter/disclosure checks and preview/live browser tests for overlap, future high priority, completion, keyboard and scope.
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
