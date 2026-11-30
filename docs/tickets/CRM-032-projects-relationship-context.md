# CRM-032 — Project relationship context

- Status: BLOCKED
- Feature/spec: [Projects listing](../projects-list-redesign.md)
- Blocked by: CRM-030, CRM-031 verified
- Owner/session: Unassigned
- Branch/base revision: feat/projects-redesign / 3cc49c0521ad023ab7527ff6b73ef17f01f50433
- Risk: high

## Objective
Project relationship context for authorized CRM users.

## Required reading
- [AGENTS.md](../../AGENTS.md)
- [ENGINEERING.md](../../ENGINEERING.md)
- [STATE.md](../../STATE.md)
- [Projects specification](../projects-list-redesign.md)
- [Accounts reference](../accounts-list-redesign.md)
- [Contacts reference](../contacts-list-redesign.md)

## Scope
Page-bounded permission-aware contact and open opportunity counts; live same-tenant predicates; direct detail/update soft-delete guards; preserve legacy consumers without leaking counts.

## Out of scope
Global shell, project form redesign (CRM-014), project detail visual redesign, unapproved role changes, schema migrations, new dependencies, production deployment.

## Acceptance criteria
- [ ] Related VIEW independently enforced
- [ ] deleted/foreign records excluded
- [ ] no misleading zero
- [ ] deleted detail/update rejected
- [ ] negative tests.

## Verification plan
Node 22; frontend npm ci, npm run build, scoped lint and lint-regression comparison, focused Node tests and Playwright at 360/768/1440, reduced motion and restricted roles; existing Accounts/Contacts regressions. Backend npm test, isolated MySQL and negative authorization tests for affected API behavior. Synthetic data only.

## Evidence and review
- Baseline: 3cc49c0521ad023ab7527ff6b73ef17f01f50433
- Checks: NOT RUN
- Independent review: Pending
- PR/integration evidence: Pending

## Handoff
- Next authorized action: Verify dependencies before claiming.
- Updated: 2026-11-30
