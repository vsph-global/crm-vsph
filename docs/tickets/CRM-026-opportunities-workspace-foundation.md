# CRM-026 — Opportunities workspace foundation

- Status: IN_REVIEW
- Feature/spec: [Opportunities listing](../opportunities-list-redesign.md)
- Blocked by: None
- Owner/session: Opportunities redesign session
- Branch/base revision: feat/opportunities-redesign / 3cc49c0521ad023ab7527ff6b73ef17f01f50433
- Risk: standard

## Objective
Opportunities workspace foundation for BDEs and organization administrators.

## Required reading
- [AGENTS.md](../../AGENTS.md)
- [ENGINEERING.md](../../ENGINEERING.md)
- [STATE.md](../../STATE.md)
- [Specification](../opportunities-list-redesign.md)
- [Accounts reference](../accounts-list-redesign.md)

## Scope
Native listing, existing API search/stage, page reset, obsolete response suppression, responsive table, permission-aware actions, existing detail/form/CSV and delete entrypoints, fixture preview. Reuse Contacts checkbox morph and press feedback; no new motion dependency.

## Out of scope
Global shell, form redesign (CRM-013), role policy changes, schema migrations, new dependencies and deployment.

## Acceptance criteria
- [x] Search and stage reset page (CI 46419516563, first browser test PASS)
- [ ] obsolete responses cannot win
- [ ] distinct empty and error/retry
- [ ] permission-aware actions
- [ ] URL opens and closes detail
- [ ] responsive selection and keyboard/reduced-motion
- [ ] existing CSV works
- [ ] regression evidence.

## Verification plan
Node 22; focused Node tests, scoped ESLint, frontend build, Chromium at 360/768/1440, Contacts/Accounts regressions, isolated backend tests, independent review, maintainer visual acceptance.

## Evidence and review
- Baseline: 3cc49c0521ad023ab7527ff6b73ef17f01f50433
- CI [46419516563](https://github.com/ThunderKhan/crm-vsph/actions/runs/46419516563) at 11946bc: frontend unit suites, production build, strict and regression lint, Accounts and Contacts browser regressions, backend regression and isolated MySQL/Prisma gates PASS. Opportunities Chromium: 1 passed, 2 failed; both fail at ambiguous accessible-name locator for Enterprise partnership (matches record button and Actions for Enterprise partnership). Three occurrences changed to exact name matching; all assertions retained. Fresh full CI [46420472960](https://github.com/ThunderKhan/crm-vsph/actions/runs/46420472960) at 66c8c7e SUCCESS, including 3/3 Opportunities browser checks and both jobs. User authorized progression to CRM-027; independent review and visual release acceptance pending. No application code change. Local runtime retest not performed.
- Acceptance and independent review: Pending.
- PR/integration: Pending.

## Handoff
- Next authorized action: CRM-027 authorized; retain independent review and release acceptance.
- Updated: 2026-11-30
