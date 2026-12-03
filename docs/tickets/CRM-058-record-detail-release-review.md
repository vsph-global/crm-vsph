# CRM-058 — Integrated release review

- Status: BLOCKED
- Feature/spec: [record-detail-redesign.md](../record-detail-redesign.md)
- Blocked by: CRM-057 verification
- Owner/session: Unassigned
- Branch/base revision: feat/unified-record-detail-redesign / cdbaca158ff28deaaf966a86395e29d501f4a55d
- Risk: Standard

## Required reading
AGENTS.md, ENGINEERING.md, STATE.md, DESIGN.md, frontend/DESIGN.md, feature specification, relevant module preview and tests.

## Scope and acceptance
- [ ] Audit scope and fresh CI, independent reviewer, maintainer visual acceptance, rollback and smoke plan, no backend/schema/dependency change.
- [ ] Applicable checks executed with evidence; no permission or behavior regressions.

## Out of scope
Backend, schema, dependencies, auth policy, unrelated modules and production deployment.

## Verification plan
Final revision CI, compare with upstream, independent review and visual acceptance; no PR/merge/deploy without approval. No production writes. Rollback: revert scoped commits.

## Evidence and review
- Baseline: cdbaca158ff28deaaf966a86395e29d501f4a55d
- Checks: NOT RUN
- Independent review: Pending

## Handoff
Next: Await blocking evidence.
Updated 2026-12-03.
