# CRM-071 — Organization work progress workspace

- Status: IN_REVIEW
- Feature/spec: [Team workspace redesign](../team-workspace-redesign.md)
- Blocked by: CRM-067
- Owner/session: Team work progress implementation session
- Branch/base revision: feat/team-workspace-redesign / 7356bc5a1d1b7ea881cf25f8c86f06c67b8e8c5c
- Risk: Standard

## Objective
Organization work progress workspace as an independently verifiable outcome.

## Required reading
- [AGENTS.md](../../AGENTS.md), [ENGINEERING.md](../../ENGINEERING.md), [STATE.md](../../STATE.md), [PRODUCT.md](../../PRODUCT.md), [DESIGN.md](../../DESIGN.md), [CRM design](../../frontend/DESIGN.md)
- [Specification](../team-workspace-redesign.md), relevant implementation and tests; task-relevant skills per AGENTS.

## Scope
Retain all metrics; distinguish completion rate and recorded progress, unassigned and zero cases, loading/error and accessible numeric comparison.

## Out of scope
No unrelated routes, API/schema changes, live email, production data or deployment. 

## Acceptance criteria
- [ ] Total, Completed, To do, In progress, Blocked and Overdue preserved; overdue is an overlapping unfinished-task subset.
- [ ] Completion rate derived from completed/total, separate from backend recorded average, undefined rates shown as not applicable for zero tasks.
- [ ] All returned assignees including Unassigned retained; numeric comparison with accessible labels and contained horizontal scroll.
- [ ] Loading, error/retry, empty and refresh states independent from employee-directory fetching; wrong-scope or invalid aggregates fail closed.
- [ ] Focused unit tests, browser tests including 320px and full existing CI; independent visual review pending.

## Verification plan
Node 22, focused frontend tests, scoped lint, production build and fixture exclusion, Playwright synthetic preview, existing full frontend checks and backend CI. Inspect screenshots; no production writes. Rollback by scoped revert.

## Evidence and review
- Baseline: 7356bc5a1d1b7ea881cf25f8c86f06c67b8e8c5c
- Dependency: CRM-070 corrective CI 47175183990 SUCCESS; maintainer authorized CRM-071.
- Checks: [CI 47177711512](https://github.com/ThunderKhan/crm-vsph/actions/runs/47177711512) at 1e9dde5 FAILED on one new react-hooks/exhaustive-deps warning at TeamWorkProgress.jsx:41:23, causing both lint gates to fail. Focused and full unit tests, build, fixture exclusion, Team browser (15/15), contact browser (88/88), record-detail browser (34/34) and all backend gates passed. Corrected cleanup using a stable invalidation callback, preserving the latest request sequence and lock release without a new lint suppression. Corrective [CI 47181858392](https://github.com/ThunderKhan/crm-vsph/actions/runs/47181858392) at 6edfa07 completed SUCCESS, including both lint gates and all browser/backend regressions; local runtime unavailable.
- Decisions: lazy fetch only while Work view mounted; no additional API, use existing organization-scoped task aggregate; no assumption that people without returned tasks have data; whole percentage rounding, zero denominator shown as dash; validate status and by-user totals against API contract. Retain focusable horizontal scroll for comparative table.
- Skills: interface-design, better-layout, better-accessibility and prior table-fixes guidance.
- Acceptance evidence: Pending
- Independent review: Pending
- PR/integration evidence: Pending

## Handoff
- Next authorized action: Maintainer authorized CRM-072 after successful corrective CI. Independent review remains pending.
- Updated: 2026-12-04
