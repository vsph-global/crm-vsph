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
- Checks: PASS at 9dc8122 (455 CI tests; 441 local non-DB checks); corrective review revision CI pending
- Independent review: Pending

## Handoff
Next: Confirm final audit revision CI, independent review and explicit visual acceptance; then seek separate PR authorization.
Updated 2026-12-03.

## Release audit
[Integrated release audit](../record-detail-release-audit.md) records the complete verified scope, CI evidence, downloaded screenshot review, permission and contract parity, rollback and post-release smoke plan. Original 27-path diff contains no backend/schema/dependency changes. No application changes for this ticket. Added audit document to existing CI path filter so this release checkpoint automatically runs fresh verification. No independent reviewer, maintainer visual approval, PR, merge or deploy claimed. Keep IN_REVIEW.

## Final CI blocker — inherited invitation deadlock
Run [47073707386](https://github.com/ThunderKhan/crm-vsph/actions/runs/47073707386) at `35dcc5dd416eae821cdde3621939306dbe36efbc`: frontend passed all gates, backend bootstrap and contact HTTP test passed; full backend suite 145/146, invitation concurrency test failed at prisma.invitation.create with transaction write-conflict/deadlock. Backend unchanged from upstream at that revision. User explicitly authorized correction and fresh CI. This is a separate narrow backend reliability fix, not UI scope: opt-in bounded retry (4 total attempts) for standalone invitation creation on Prisma P2034 only, fresh transaction and tenant lock per attempt, no retries for authorization/unique/connection failures; caller-owned transactions remain untouched. No email send inside retry callback, no change to token/issuer/tenant/role checks or schema. Three focused unit regressions; existing DB concurrency test unchanged. Local DB reproduction unavailable and precise deadlock lock cycle not captured; fresh CI and separate backend review required before merge. Prior UI audit still applies to reviewed revision, but final branch now includes backend changes; do not describe final branch as frontend-only. Recommend independent review and splitting this fix into a separate PR before the redesign merge if maintainers prefer.

## Fresh differential self-review and corrective checkpoint
User authorized a complete review of this redesign branch, justified corrections in one commit and fresh CI; explicitly deferred dependency remediation and local DB testing. No separate reviewer/subagent is available in this connector session; this is a fresh implementer self-review, not independent approval.

Reviewed baseline `cdbaca158ff28deaaf966a86395e29d501f4a55d` and head `9dc8122cb57f93009d810b736884ae3708e02948`: 11 commits ahead, 0 behind, 31 paths changed. Prior verified run [47075735788](https://github.com/ThunderKhan/crm-vsph/actions/runs/47075735788) SUCCESS (455 tests: 126 frontend unit, 179 Chromium, 150 backend; invitation concurrency and retry tests passed). User-supplied Windows logs at that revision: 126 frontend unit, 179 browser, 136 backend non-DB = 441 executed passing checks; 13 DB tests intentionally skipped in final local run. Local bootstrap previously failed on npm argument forwarding; no local DB pass claimed. CI is authoritative for DB testing. Strict scoped lint, production build, marker scan locally passed; full lint regression CI 51 -> 44 with no new findings. Browser runner install resolves transitive packages separately from locked production build. npm audit findings recorded in conversation and deferred by user, not resolved or declared safe.

Findings addressed:
- Medium (all three): overflow menu was positioned relative to its 44px trigger. On wrapped mobile rows at the left edge, right-aligned 192px dropdown can extend beyond the viewport. Position it against the full action group, constrain viewport width, retain focus/dismissal and 44px target. Add 9 browser tests across 360/768/1440, including hit-testing the actual button rather than only visibility.
- Medium (all three): async delete success invokes a stale parent close callback after record-local component unmount, potentially closing a newly selected record. Use synchronous layout-effect lifetime tracking; preserve truthful mutation toast but suppress obsolete navigation and unmounted state updates. Project menu closes/restores trigger before confirm to match other modules. Add 3 controlled delayed-receipt tests: delete first record, return, open another, release confirmed response and preserve second record. No server mutation/receipt policy changes; no automatic retry. Existing tests for cancellation/unknown results retained. Leaving during a real pending write may still require list refresh; no cancellation of committed mutation is implied.
- Low (Campaign): a non-array relationship response with a truthy length can crash on .map. Gate mapping with Array.isArray and preserve explicit unavailable state; add malformed collections regression.

Reviewed permission guard parity, existing route/deep link and edit/create callbacks, record fetch cleanup and ID guards, shared CSS scope, DEV-only adapter/production marker scans, and prior P2034 fix. Retry helper is opt-in for standalone invitation creation only; entire DB-only transaction reacquires tenant lock and revalidates issuer; no delivery within retry, no retries on ambiguous connection or authorization failures, bounded attempts; original caller-owned transactions remain unchanged. No additional backend changes in this checkpoint. Full application security review beyond changed scope is not claimed. No dependencies, schema, API contracts, permission policy or production configuration changed. New cases authored but not executed locally; connector-only, final CI required. Independent approval and explicit maintainer visual acceptance remain pending; no PR/merge/deploy authorized. Rollback by reverting this single corrective commit, then existing scoped rollback plan.
