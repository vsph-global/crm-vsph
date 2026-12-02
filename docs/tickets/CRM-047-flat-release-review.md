# CRM-047 — Integrated regression and release review

- Status: BLOCKED
- Feature/spec: [flat-interface-redesign.md](../flat-interface-redesign.md)
- Blocked by: CRM-048–050 verification and independent release review; historical CRM-046 gate satisfied at 6c01461
- Owner/session: ChatGPT
- Branch/base revision: `feat/flat-interface-redesign` / `15fbb1e8562bfb50cdd063871a41991cb389b747`
- Risk: Standard

## Objective and scope

Verify integrated build, tests, scope and preview isolation; independent review and maintainer acceptance.

## Required reading

- [AGENTS.md](../../AGENTS.md), [ENGINEERING.md](../../ENGINEERING.md), [STATE.md](../../STATE.md)
- [Specification](../flat-interface-redesign.md) and relevant UI skills.

## Out of scope

Backend, API, permissions, data models, other modules, table changes, deployment.

## Acceptance criteria

- [x] Build/lint/regression evidence recorded
- [ ] Independent review and maintainer approval resolved
- [x] No production deployment without authorization

## Verification plan

Node 22, frontend locked install, build, scoped lint, relevant existing and new Playwright coverage. Test synthetic fixtures only.

## Evidence and review

- Baseline: 15fbb1e8562bfb50cdd063871a41991cb389b747
- Checks: [CI 46834269805](https://github.com/ThunderKhan/crm-vsph/actions/runs/46834269805) SUCCESS at `6c014613e96847743050a3c8641d4a12d1a7fac0`: frontend and backend jobs succeeded, including dashboard/contact model regression, locked production build and dashboard preview isolation, strict scoped dashboard/contact lint, dashboard preview and mocked authenticated browser workflows, contact browser regression, login browser regression, Prisma validation/build, isolated MySQL migration parity, dashboard HTTP/DB and backend regression. Failure-artifact upload skipped as expected on success. Job/step conclusions verified via GitHub; exact test counts not retrieved.
- [Integrated release audit](../flat-interface-release-audit.md): source scope and targeted contrast review complete; documentation-only handoff commit requires fresh branch CI as appropriate.
- Independent review: Pending; separate reviewer unavailable in this session; author self-review does not substitute. Maintainer accepted visual previews and authorized CRM-047, not merge or deployment.
- Integration: Pending

## Proposed milestone extension

See [dashboard enhancement proposal](../dashboard-enhancement.md), CRM-048–050 (approved 2026-12-02). Existing release evidence remains valid only for its reviewed revision. Final release audit and CI must be refreshed after all enhancement verification gates; no release on old evidence.

## Handoff

- Next authorized action: Verify CRM-048–050, refresh integrated audit, obtain separate reviewer approval and verify latest head CI; open PR only when authorized. No merge/deployment.
- Updated: 2026-12-02
