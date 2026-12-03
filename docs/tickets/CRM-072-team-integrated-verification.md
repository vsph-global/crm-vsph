# CRM-072 — Integrated responsive, motion and accessibility verification

- Status: BLOCKED
- Feature/spec: [Team workspace redesign](../team-workspace-redesign.md)
- Blocked by: CRM-068, CRM-069, CRM-070, CRM-071
- Owner/session: Unassigned
- Branch/base revision: feat/team-workspace-redesign / c1ba89e410441495523825d1004b58c6cd645aa7
- Risk: Standard

## Objective
Integrated responsive, motion and accessibility verification as an independently verifiable outcome.

## Required reading
- [AGENTS.md](../../AGENTS.md), [ENGINEERING.md](../../ENGINEERING.md), [STATE.md](../../STATE.md), [PRODUCT.md](../../PRODUCT.md), [DESIGN.md](../../DESIGN.md), [CRM design](../../frontend/DESIGN.md)
- [Specification](../team-workspace-redesign.md), relevant implementation and tests; task-relevant skills per AGENTS.

## Scope
Browser widths, keyboard, reduced motion, focus, long records, failure states, production fixture exclusion and unrelated route regressions; inspect screenshots.

## Out of scope
No unrelated routes, API/schema changes, live email, production data or deployment. 

## Acceptance criteria
- [ ] User-facing behavior described in scope is demonstrated.
- [ ] Existing authorization and data contracts preserved; negative and failure cases covered.
- [ ] Applicable regression, accessibility and responsive checks recorded.

## Verification plan
Node 22, focused frontend tests, scoped lint, production build and fixture exclusion, Playwright synthetic preview, existing full frontend checks and backend CI. Inspect screenshots; no production writes. Rollback by scoped revert.

## Evidence and review
- Baseline: c1ba89e410441495523825d1004b58c6cd645aa7
- Checks: NOT RUN; await dependencies.
- Acceptance evidence: Pending
- Independent review: Pending
- PR/integration evidence: Pending

## Handoff
- Next authorized action: Maintainer authorized CRM-072; wait for verified CRM-071 corrective CI before claiming or implementing this ticket.
- Updated: 2026-12-04
