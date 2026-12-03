# CRM-058 — Integrated release review

- Status: IN_REVIEW
- Feature/spec: [record-detail-redesign.md](../record-detail-redesign.md)
- Blocked by: None for audit; final CI, independent and maintainer acceptance outstanding
- Owner/session: ChatGPT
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
- Checks: PASS at reviewed application revision 2a97f7a (452 tests); final audit revision CI pending
- Independent review: Pending

## Handoff
Next: Confirm final audit revision CI, independent review and explicit visual acceptance; then seek separate PR authorization.
Updated 2026-12-03.

## Release audit
[Integrated release audit](../record-detail-release-audit.md) records the complete verified scope, CI evidence, downloaded screenshot review, permission and contract parity, rollback and post-release smoke plan. Original 27-path diff contains no backend/schema/dependency changes. No application changes for this ticket. Added audit document to existing CI path filter so this release checkpoint automatically runs fresh verification. No independent reviewer, maintainer visual approval, PR, merge or deploy claimed. Keep IN_REVIEW.

## Final CI blocker — inherited invitation deadlock
Run [47073707386](https://github.com/ThunderKhan/crm-vsph/actions/runs/47073707386) at `35dcc5dd416eae821cdde3621939306dbe36efbc`: frontend passed all gates, backend bootstrap and contact HTTP test passed; full backend suite 145/146, invitation concurrency test failed at prisma.invitation.create with transaction write-conflict/deadlock. Backend unchanged from upstream at that revision. User explicitly authorized correction and fresh CI. This is a separate narrow backend reliability fix, not UI scope: opt-in bounded retry (4 total attempts) for standalone invitation creation on Prisma P2034 only, fresh transaction and tenant lock per attempt, no retries for authorization/unique/connection failures; caller-owned transactions remain untouched. No email send inside retry callback, no change to token/issuer/tenant/role checks or schema. Three focused unit regressions; existing DB concurrency test unchanged. Local DB reproduction unavailable and precise deadlock lock cycle not captured; fresh CI and separate backend review required before merge. Prior UI audit still applies to reviewed revision, but final branch now includes backend changes; do not describe final branch as frontend-only. Recommend independent review and splitting this fix into a separate PR before the redesign merge if maintainers prefer.
