# CRM-055 — Project detail layout

- Status: BLOCKED
- Feature/spec: [record-detail-redesign.md](../record-detail-redesign.md)
- Blocked by: CRM-054 automated checkpoint
- Owner/session: Unassigned
- Branch/base revision: feat/unified-record-detail-redesign / cdbaca158ff28deaaf966a86395e29d501f4a55d
- Risk: Standard

## Required reading
AGENTS.md, ENGINEERING.md, STATE.md, DESIGN.md, frontend/DESIGN.md, feature specification, relevant module preview and tests.

## Scope and acceptance
- [ ] Adopt flat layout; preserve status/type/date semantics, task creation, edit/delete, activity and project_id links. No invented owner or metrics.
- [ ] Applicable checks executed with evidence; no permission or behavior regressions.

## Out of scope
Backend, schema, dependencies, auth policy, unrelated modules and production deployment.

## Verification plan
Project preview and existing project browser suite; scoped lint/build. No production writes. Rollback: revert scoped commits.

## Evidence and review
- Baseline: cdbaca158ff28deaaf966a86395e29d501f4a55d
- Checks: NOT RUN
- Independent review: Pending

## Handoff
Next: Await blocking evidence.
Updated 2026-12-03.
