# CRM-056 — Campaign detail layout

- Status: READY
- Feature/spec: [record-detail-redesign.md](../record-detail-redesign.md)
- Blocked by: None — CRM-054 checkpoint verified at 3be4334
- Owner/session: Unassigned
- Branch/base revision: feat/unified-record-detail-redesign / cdbaca158ff28deaaf966a86395e29d501f4a55d
- Risk: Standard

## Required reading
AGENTS.md, ENGINEERING.md, STATE.md, DESIGN.md, frontend/DESIGN.md, feature specification, relevant module preview and tests.

## Scope and acceptance
- [ ] Adopt flat layout; preserve Details, Contacts, Opportunities and Activity, permission-aware counts, links, edit/delete/contact creation. Distinguish zero, unavailable and restricted.
- [ ] Applicable checks executed with evidence; no permission or behavior regressions.

## Out of scope
Backend, schema, dependencies, auth policy, unrelated modules and production deployment.

## Verification plan
Campaign preview and existing campaign browser suite; scoped lint/build. No production writes. Rollback: revert scoped commits.

## Evidence and review
- Baseline: cdbaca158ff28deaaf966a86395e29d501f4a55d
- Checks: NOT RUN
- Independent review: Pending

## Handoff
Next: Implement on feature branch after current checkpoint; no dependency on CRM-055.
Updated 2026-12-03.
