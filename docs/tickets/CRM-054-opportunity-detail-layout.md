# CRM-054 — Opportunity detail and shared layout

- Status: IN_PROGRESS
- Feature/spec: [record-detail-redesign.md](../record-detail-redesign.md)
- Blocked by: None
- Owner/session: ChatGPT
- Branch/base revision: feat/unified-record-detail-redesign / cdbaca158ff28deaaf966a86395e29d501f4a55d
- Risk: Standard

## Required reading
AGENTS.md, ENGINEERING.md, STATE.md, DESIGN.md, frontend/DESIGN.md, feature specification, relevant module preview and tests.

## Scope and acceptance
- [ ] Match Contact Details with shared presentation, preserve all fields, permissions, relations, next step, activity, edit/create/delete and return paths. Add focused preview/browser geometry and interaction regression.
- [ ] Applicable checks executed with evidence; no permission or behavior regressions.

## Out of scope
Backend, schema, dependencies, auth policy, unrelated modules and production deployment.

## Verification plan
Opportunity preview, existing opportunity browser suite, scoped lint/build; shared layout gate. No production writes. Rollback: revert scoped commits.

## Evidence and review
- Baseline: cdbaca158ff28deaaf966a86395e29d501f4a55d
- Checks: NOT RUN
- Independent review: Pending

## Handoff
Next: Implement first slice and verify.
Updated 2026-12-03.
