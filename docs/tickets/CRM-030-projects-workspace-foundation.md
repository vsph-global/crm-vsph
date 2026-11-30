# CRM-030 — Projects workspace foundation

- Status: IN_REVIEW
- Feature/spec: [Projects listing](../projects-list-redesign.md)
- Blocked by: None
- Owner/session: Projects redesign session
- Branch/base revision: feat/projects-redesign / 3cc49c0521ad023ab7527ff6b73ef17f01f50433
- Risk: standard

## Objective
Projects workspace foundation for authorized CRM users.

## Required reading
- [AGENTS.md](../../AGENTS.md)
- [ENGINEERING.md](../../ENGINEERING.md)
- [STATE.md](../../STATE.md)
- [Projects specification](../projects-list-redesign.md)
- [Accounts reference](../accounts-list-redesign.md)
- [Contacts reference](../contacts-list-redesign.md)

## Scope
Flat native-shell list, real existing API, search, pagination, accessible actions, page-local selection and current-page safe CSV. Existing form/detail entry, isolated synthetic preview, retry, responsive states and motion.

## Out of scope
Global shell, project form redesign (CRM-014), project detail visual redesign, unapproved role changes, schema migrations, new dependencies, production deployment.

## Acceptance criteria
- [ ] Search resets page/selection
- [ ] stale requests ignored
- [ ] restricted CREATE/EDIT/DELETE hidden
- [ ] existing entry points work
- [ ] viewport and keyboard checks
- [ ] unsupported preview requests fail closed.

## Verification plan
Node 22; frontend npm ci, npm run build, scoped lint and lint-regression comparison, focused Node tests and Playwright at 360/768/1440, reduced motion and restricted roles; existing Accounts/Contacts regressions. Backend npm test, isolated MySQL and negative authorization tests for affected API behavior. Synthetic data only.

## Evidence and review
- Baseline: 3cc49c0521ad023ab7527ff6b73ef17f01f50433
- Checks: Remote connector checkpoint; local git ls-remote failed DNS resolution. Isolated Node 22.16.0 test suite 4/4 PASS against reconstructed exact committed blobs (helper efa81aa, fixture eabced2, test 64f272d; git hash-object matched all three). Full build, lint, browser, backend, red/green and runtime visual checks NOT RUN locally. CI [46420019573](https://github.com/ThunderKhan/crm-vsph/actions/runs/46420019573) for afda5b9 pending when checked. Initial checkpoint e5d7c93 had malformed search JSX; corrected in afda5b9. No completion claim.
- Independent review: Pending
- PR/integration evidence: Pending

## Handoff
- Next authorized action: Verify committed source, CI and isolated preview before CRM-031.
- Updated: 2026-11-30

## Foundation CI checkpoint
CI 46420019573 on afda5b9: SUCCESS (frontend build, scoped and regression lint, Projects/Accounts/Contacts browser suites, isolated MySQL, Prisma and full backend). User authorized progression to CRM-031. Independent review and maintainer visual acceptance remain pending; no DONE claim.

## Final audit checkpoint
[Release audit](../projects-list-release-audit.md) records observed CI, source findings and unresolved review/integration gates. No DONE claim; real form smoke and delayed-response regression remain pending where applicable.
