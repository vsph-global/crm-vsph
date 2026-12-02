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

- [ ] Contact detail shell uses the exact #F8FAFC scoped canvas token
- [ ] Content panels flat; controls, tables and activity behavior preserved
- [ ] Populated and mobile browser checks pass

## Verification plan

Node 22, frontend locked install, build, scoped lint, relevant existing and new Playwright coverage. Test synthetic fixtures only.

## Evidence and review

- Baseline: 15fbb1e8562bfb50cdd063871a41991cb389b747
- Source changes and browser assertions authored; exact screenshot color sampled and encoded as a dedicated theme token. Remote compare confirmed scoped frontend presentation, test and documentation changes only; local GitHub DNS resolution failed. Build, lint, unit, browser and actual visual checks NOT RUN.
- Maintainer visual acceptance: user reported checking both previews and authorized next ticket on 2026-12-02. Exact viewport/test output not supplied.
- Independent review: Pending
- Integration: Pending

## Handoff

- Next authorized action: Verify automated checks via branch CI; independent review pending.
- Updated: 2026-12-02
