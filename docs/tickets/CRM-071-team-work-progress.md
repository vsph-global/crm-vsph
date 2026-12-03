# CRM-071 — Organization work progress workspace

- Status: IN_PROGRESS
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
- Checks: NOT RUN at submission; local runtime unavailable. Added pure aggregate validation and browser tests for completion vs recorded progress, unassigned, zero, loading, failure/retry/refresh and wrong scope.
- Decisions: lazy fetch only while Work view mounted; no additional API, use existing organization-scoped task aggregate; no assumption that people without returned tasks have data; whole percentage rounding, zero denominator shown as dash; validate status and by-user totals against API contract. Retain focusable horizontal scroll for comparative table.
- Skills: interface-design, better-layout, better-accessibility and prior table-fixes guidance.
- Acceptance evidence: Pending
- Independent review: Pending
- PR/integration evidence: Pending

## Handoff
- Next authorized action: Verify fresh CI and screenshot evidence before CRM-072 integrated verification.
- Updated: 2026-12-04
