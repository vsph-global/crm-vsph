# CRM-047 — Integrated regression and release review

- Status: IN_REVIEW
- Feature/spec: [flat-interface-redesign.md](../flat-interface-redesign.md)
- Blocked by: None for source/CI audit — CRM-048–050 automated gates satisfied; final approval and independent review pending
- Owner/session: ChatGPT
- Branch/base revision: `feat/flat-interface-redesign` / `15fbb1e8562bfb50cdd063871a41991cb389b747`
- Risk: Standard

## Objective and scope

Verify the flat Dashboard and Contact Detail plus approved CRM-048–050 dashboard enhancements, integrated build, tests, scope and preview isolation; independent review and maintainer acceptance.

## Required reading

- [AGENTS.md](../../AGENTS.md), [ENGINEERING.md](../../ENGINEERING.md), [STATE.md](../../STATE.md)
- [Specification](../flat-interface-redesign.md), [approved dashboard enhancement](../dashboard-enhancement.md) and relevant UI/review skills.

## Out of scope

Backend, API, permissions, database schema, other modules, unrelated table changes, deployment. Approved dashboard-only presentation/model/preview changes are in scope.

## Acceptance criteria

- [x] Build/lint/regression evidence recorded
- [ ] Independent review and maintainer approval resolved
- [x] No production deployment without authorization

## Verification plan

Node 22, frontend locked install, build, scoped lint, relevant existing and new Playwright coverage. Test synthetic fixtures only.

## Evidence and review

- Baseline: 15fbb1e8562bfb50cdd063871a41991cb389b747
- Checks: [CI 46834269805](https://github.com/ThunderKhan/crm-vsph/actions/runs/46834269805) SUCCESS at `6c014613e96847743050a3c8641d4a12d1a7fac0`: frontend and backend jobs succeeded, including dashboard/contact model regression, locked production build and dashboard preview isolation, strict scoped dashboard/contact lint, dashboard preview and mocked authenticated browser workflows, contact browser regression, login browser regression, Prisma validation/build, isolated MySQL migration parity, dashboard HTTP/DB and backend regression. Failure-artifact upload skipped as expected on success. Job/step conclusions verified via GitHub; exact test counts not retrieved.
- Final enhanced revision checks: [CI 46844057516](https://github.com/ThunderKhan/crm-vsph/actions/runs/46844057516) SUCCESS at `cc964167b05e967a73450a89d415163317f29269`: frontend and backend jobs succeeded. Verified individual job/step conclusions for locked install/build, dashboard/contact/login model and browser regression, strict scoped lint, dashboard preview bundle isolation, Prisma validation/build, isolated MySQL bootstrap/migration repeat/schema parity, authenticated dashboard DB/HTTP integration and existing backend regression. Failure-artifact upload skipped as expected. Exact test counts and raw logs not retrieved.
- [Integrated release audit](../flat-interface-release-audit.md): updated source/scope review complete; documentation-only handoff requires latest-head CI before release.
- Independent review: Pending; separate reviewer unavailable in this session; author self-review does not substitute. Maintainer accepted original flat previews and authorized progression through CRM-050 and final review. Explicit acceptance of enhanced dashboard previews, independent reviewer approval, merge and deployment remain outstanding.
- Integration: Pending

## Approved milestone extension

See [dashboard enhancement proposal](../dashboard-enhancement.md), CRM-048–050 (approved 2026-12-02). Historical flat-only evidence preserved. Final enhanced application CI and source audit recorded at cc96416; no release on stale evidence.

## Handoff

- Next authorized action: Obtain enhanced visual acceptance and separate reviewer approval, verify latest documentation-only head CI, and prepare/open PR only when authorized. No merge/deployment.
- Updated: 2026-12-02
