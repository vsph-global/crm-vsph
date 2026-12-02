# CRM-045 — Flat contact detail workspace

- Status: IN_REVIEW
- Feature/spec: [flat-interface-redesign.md](../flat-interface-redesign.md)
- Blocked by: None (approved shared canvas specification)
- Owner/session: ChatGPT
- Branch/base revision: `feat/flat-interface-redesign` / `15fbb1e8562bfb50cdd063871a41991cb389b747`
- Risk: Standard

## Objective and scope

Flatten identity, properties and activity/opportunity workspace; reuse full contact preview.

## Required reading

- [AGENTS.md](../../AGENTS.md), [ENGINEERING.md](../../ENGINEERING.md), [STATE.md](../../STATE.md)
- [Specification](../flat-interface-redesign.md) and relevant UI skills.

## Out of scope

Backend, API, permissions, data models, other modules, table changes, deployment.

## Acceptance criteria

- [x] Contact detail shell uses the exact #F8FAFC scoped canvas token
- [x] Content panels flat; controls, tables and activity behavior preserved
- [x] Populated and mobile browser checks pass

## Verification plan

Node 22, frontend locked install, build, scoped lint, relevant existing and new Playwright coverage. Test synthetic fixtures only.

## Evidence and review

- Baseline: 15fbb1e8562bfb50cdd063871a41991cb389b747
- Source changes and browser assertions authored; exact screenshot color sampled and encoded as a dedicated theme token. Remote compare confirmed scoped frontend presentation, test and documentation changes only; local GitHub DNS resolution failed. Build, lint, unit, browser and actual visual checks NOT RUN.
- Maintainer visual acceptance: user reported checking both previews and authorized next ticket on 2026-12-02. Exact viewport/test output not supplied.
- Automated verification: [CI 46834269805](https://github.com/ThunderKhan/crm-vsph/actions/runs/46834269805) SUCCESS at `6c014613e96847743050a3c8641d4a12d1a7fac0`: frontend and backend jobs succeeded, including dashboard/contact model regression, locked production build and dashboard preview isolation, strict scoped dashboard/contact lint, dashboard preview and mocked authenticated browser workflows, contact browser regression, login browser regression, Prisma validation/build, isolated MySQL migration parity, dashboard HTTP/DB and backend regression. Failure-artifact upload skipped as expected on success. Job/step conclusions verified via GitHub; exact test counts not retrieved.
- Independent review: Pending
- Integration: Pending

## Handoff

- Next authorized action: Automated and maintainer visual gates satisfied; independent release review and integration pending (CRM-047).
- Updated: 2026-12-02
