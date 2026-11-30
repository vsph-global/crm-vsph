# CRM-032 — Project relationship context

- Status: IN_REVIEW
- Feature/spec: [Projects listing](../projects-list-redesign.md)
- Blocked by: None — CRM-030/031 CI passed; progression authorized
- Owner/session: Projects redesign session
- Branch/base revision: feat/projects-redesign / 3cc49c0521ad023ab7527ff6b73ef17f01f50433
- Risk: high

## Objective
Project relationship context for authorized CRM users.

## Required reading
- [AGENTS.md](../../AGENTS.md)
- [ENGINEERING.md](../../ENGINEERING.md)
- [STATE.md](../../STATE.md)
- [Projects specification](../projects-list-redesign.md)
- [Accounts reference](../accounts-list-redesign.md)
- [Contacts reference](../contacts-list-redesign.md)

## Scope
Page-bounded permission-aware contact and open opportunity counts; live same-tenant predicates; direct detail/update soft-delete guards; preserve legacy consumers without leaking counts.

## Out of scope
Global shell, project form redesign (CRM-014), project detail visual redesign, unapproved role changes, schema migrations, new dependencies, production deployment.

## Acceptance criteria
- [x] Related VIEW independently enforced
- [x] deleted/foreign records excluded
- [x] no misleading zero
- [x] deleted detail/update rejected
- [x] negative tests.

## Verification plan
Node 22; frontend npm ci, npm run build, scoped lint and lint-regression comparison, focused Node tests and Playwright at 360/768/1440, reduced motion and restricted roles; existing Accounts/Contacts regressions. Backend npm test, isolated MySQL and negative authorization tests for affected API behavior. Synthetic data only.

## Evidence and review
- Baseline: 3cc49c0521ad023ab7527ff6b73ef17f01f50433
- Checks: source checkpoint; helper unit and HTTP negative tests authored, Playwright coverage added; execution pending CI. Local checkout unavailable; red/green and visual checks NOT RUN locally.
- Independent review: Pending
- PR/integration evidence: Pending

## Handoff
- Next authorized action: Verify CI and review before CRM-033.
- Updated: 2026-11-30

## Implemented contract
- Opt-in context=1, validated scalar. Contacts: direct contact_project_fk, same tenant, live (all statuses). Open opportunities: direct opportunity_project_id, same tenant, PITCH_DONE/FOLLOW_UP/CONTRACT_OUT. Opportunities hard-deleted; null and terminal stages excluded from open count.
- Independent server VIEW gates, two page-bounded groupBy queries at most, no unauthorized aggregate query. Platform-wide scope unavailable, consistent with Accounts. Failures unavailable, zero only after successful aggregation. Foreign/deleted parent defense.
- Legacy _count object retained; permitted live contacts and all opportunities (including closed/unset) preserved as numeric fields, denied/unavailable omitted instead of zero. This intentionally hardens legacy disclosure; the verified project picker uses identity fields only.
- Detail GET and atomic PUT scope live project; missing/deleted/foreign return 404, denied action 403. No role changes, no schema changes. UI displays compact relationships column only when related VIEW granted; server restricted metrics hidden and unavailable rendered as dash with explicit accessible description. Preview models partial grants and unavailable state.

## CI checkpoint
CI [46425127165](https://github.com/ThunderKhan/crm-vsph/actions/runs/46425127165) on 9c1720a SUCCESS; both jobs passed including isolated MySQL authorization, full backend and browser regressions. User authorized progression; independent review and visual acceptance pending.

## Final audit checkpoint
[Release audit](../projects-list-release-audit.md) records observed CI, source findings and unresolved review/integration gates. No DONE claim; real form smoke and delayed-response regression remain pending where applicable.
