# CRM-068 — Searchable member directory and responsive tables

- Status: IN_PROGRESS
- Feature/spec: [Team workspace redesign](../team-workspace-redesign.md)
- Blocked by: CRM-067
- Owner/session: Team directory implementation session
- Branch/base revision: feat/team-workspace-redesign / 62e2db9cb25923108098aa515b285d529dd728bb
- Risk: Standard

## Objective
Searchable member directory and responsive tables as an independently verifiable outcome.

## Required reading
- [AGENTS.md](../../AGENTS.md), [ENGINEERING.md](../../ENGINEERING.md), [STATE.md](../../STATE.md), [PRODUCT.md](../../PRODUCT.md), [DESIGN.md](../../DESIGN.md), [CRM design](../../frontend/DESIGN.md)
- [Specification](../team-workspace-redesign.md), relevant implementation and tests; task-relevant skills per AGENTS.

## Scope
Case-insensitive name/email search, one status filter, counts, no-results/reset, adaptive rows; measure actual breakpoint, preserve facts and accessible semantics.

## Out of scope
No unrelated routes, API/schema changes, live email, production data or deployment. 

## Acceptance criteria
- [ ] Case-insensitive trimmed name/email search, combined status filter and reset; counts reflect full directory and filtered results.
- [ ] Pending invitation status precedes active/inactive, review shortcut clears conflicting query; duplicate names remain separate records.
- [ ] All six fields and current authorized actions remain accessible in flat desktop table and narrow stacked rows; no page/table horizontal overflow.
- [ ] Empty organization, no matches, loading/error and retry remain distinct; result count announced and reset restores focus.
- [ ] Browser tests at 1280, 1100, 1024, 768, 390 and 320 widths, long content, tab persistence and reduced motion; full CI and visual review evidence.

## Verification plan
Node 22, focused frontend tests, scoped lint, production build and fixture exclusion, Playwright synthetic preview, existing full frontend checks and backend CI. Inspect screenshots; no production writes. Rollback by scoped revert.

## Evidence and review
- Baseline: 62e2db9cb25923108098aa515b285d529dd728bb
- Dependency: CRM-067 corrective CI 47153734520 SUCCESS; maintainer authorized next ticket.
- Checks: NOT RUN at submission; local execution unavailable. Added pure helper tests, browser assertions and existing CI integration. Responsive breakpoint provisional: 992px container width, from prior 960px table floor plus 32px buffer. Actual browser measurement/AX and screenshot inspection pending.
- Skills: external table-fixes and fixes reference, better-layout, better-accessibility, better-motion; no external scripts installed.
- Acceptance evidence: Pending
- Independent review: Pending
- PR/integration evidence: Pending

## Handoff
- Next authorized action: Inspect fresh CI and verify responsive screenshots and accessibility; resolve any failures before advancing.
- Updated: 2026-12-03
