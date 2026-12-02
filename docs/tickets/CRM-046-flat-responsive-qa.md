# CRM-046 — Cross-page responsive and accessibility verification

- Status: BLOCKED
- Feature/spec: [flat-interface-redesign.md](../flat-interface-redesign.md)
- Blocked by: CRM-044, CRM-045 verification
- Owner/session: Unassigned
- Branch/base revision: `feat/flat-interface-redesign` / `15fbb1e8562bfb50cdd063871a41991cb389b747`
- Risk: Standard

## Objective and scope

Verify both actual workspaces and resolve scoped visual/accessibility defects.

## Required reading

- [AGENTS.md](../../AGENTS.md), [ENGINEERING.md](../../ENGINEERING.md), [STATE.md](../../STATE.md)
- [Specification](../flat-interface-redesign.md) and relevant UI skills.

## Out of scope

Backend, API, permissions, data models, other modules, table changes, deployment.

## Acceptance criteria

- [ ] No clipping or horizontal overflow across supported widths
- [ ] Keyboard, focus, reduced motion and visual review recorded

## Verification plan

Node 22, frontend locked install, build, scoped lint, relevant existing and new Playwright coverage. Test synthetic fixtures only.

## Evidence and review

- Baseline: 15fbb1e8562bfb50cdd063871a41991cb389b747
- Checks: NOT RUN
- Independent review: Pending
- Integration: Pending

## Handoff

- Next authorized action: Verify dependencies before proceeding.
- Updated: 2026-12-02
