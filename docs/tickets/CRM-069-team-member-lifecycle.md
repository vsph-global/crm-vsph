# CRM-069 — Permission-aware employee lifecycle management

- Status: IN_REVIEW
- Feature/spec: [Team workspace redesign](../team-workspace-redesign.md)
- Blocked by: CRM-068
- Owner/session: Team lifecycle implementation session
- Branch/base revision: feat/team-workspace-redesign / 0d3ad023208be5df82091e01169bebfb086db55f
- Risk: High

## Objective
Permission-aware employee lifecycle management as an independently verifiable outcome.

## Required reading
- [AGENTS.md](../../AGENTS.md), [ENGINEERING.md](../../ENGINEERING.md), [STATE.md](../../STATE.md), [PRODUCT.md](../../PRODUCT.md), [DESIGN.md](../../DESIGN.md), [CRM design](../../frontend/DESIGN.md)
- [Specification](../team-workspace-redesign.md), relevant implementation and tests; task-relevant skills per AGENTS.

## Scope
Role editor, contextual menu, confirmation naming target, resend, activation/deactivation; preserve permissions, prevent duplicate requests and test failures and keyboard.

## Out of scope
No unrelated routes, API/schema changes, live email, production data or deployment. 

## Acceptance criteria
- [ ] Role labels read-only until an authorized editor opens; owner, self and protected peer admin lifecycle restrictions preserved.
- [ ] Native contextual popover with keyboard/touch support; resend inline and Manage access preserved.
- [ ] Named activation/deactivation confirmations, pending invitation revocation warning.
- [ ] Synchronous mutation lock, busy feedback, authoritative PATCH merge and refresh; failed writes retain draft, delivery warnings not reported as successful email.
- [ ] Restore focus to trigger or search if filtered record disappears; mobile and desktop tests, CI.
- [ ] Existing tenant-scoped backend authorization unchanged; negative API regression checks retained.

## Verification plan
Node 22, focused frontend tests, scoped lint, production build and fixture exclusion, Playwright synthetic preview, existing full frontend checks and backend CI. Inspect screenshots; no production writes. Rollback by scoped revert.

## Evidence and review
- Baseline: 0d3ad023208be5df82091e01169bebfb086db55f
- Dependency: CRM-068 CI 47157458378 SUCCESS; maintainer authorized CRM-069.
- Checks: [CI 47162119365](https://github.com/ThunderKhan/crm-vsph/actions/runs/47162119365) at 24d920f completed SUCCESS (frontend and backend jobs). Includes lifecycle permission, mutation failure, focus, warning, responsive browser checks and existing regression gates. Human screenshot inspection and independent review remain pending.
- Decisions: native Popover API for unclipped disclosure, ordinary buttons rather than ARIA menu, existing CreationSurface instant dialog, inline resend; retain server invitation revocation semantics. Compatibility beyond Chromium pending integrated QA.
- Skills: emil-design-eng, security-best-practices (React/Express/general reference sections inspected), test-driven-development; existing table-fixes and accessibility guidance.
- Acceptance evidence: Pending
- Independent review: Pending
- PR/integration evidence: Pending

## Handoff
- Next authorized action: Maintainer authorized CRM-070 after verified successful CI; retain independent and visual review for integrated acceptance.
- Updated: 2026-12-03
