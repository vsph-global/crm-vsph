# CRM-004 — Dataset-level contact views and filters

- Status: IN_PROGRESS
- Feature/spec: [Contacts listing](../contacts-list-redesign.md)
- Blocked by: None (CRM-003 accepted)
- Owner/session: Contacts redesign implementation session
- Branch/base revision: feat/contacts-redesign / ee9acfaa78c38a218c47c9b30b69916b7d8140d4
- Risk: standard

## Objective
Dataset-level contact views and filters for BDEs managing customer outreach.

## Required reading
- [AGENTS.md](../../AGENTS.md)
- [ENGINEERING.md](../../ENGINEERING.md)
- [STATE.md](../../STATE.md)
- [Contacts listing specification](../contacts-list-redesign.md)
- [Contact acceptance](../../log/contact-workspace-bde-acceptance.md)

## Scope
Add server-side views, composable filters and stable sorting using validated bounded parameters.

## Out of scope
Global shell, contact details redesign, role-policy changes, new dependencies and production deployment.

## Acceptance criteria
- [ ] Filter the complete authorized dataset, not only visible rows.
- [ ] Preserve tenant scope and permission checks; totals and pagination accurate.
- [ ] Negative cases and regression checks pass.

## Verification plan
Run frontend npm run lint:contact, npm run build, npm run test:contact-workspace, npm run test:contact-preview, npm run test:contact-motion and npm run test:contact-browser. Run relevant new tests and backend tests for API changes. Inspect isolated synthetic records at 360/768/1440px, keyboard navigation, reduced motion and denied actions.

## Implementation contract

The existing `GET /api/contacts` route uses CONTACTS VIEW permission and `getTenantFilter(req)`: tenant-wide records for organizational users, existing platform-superadmin scope otherwise. Preserve this policy. Existing soft-deletion filtering and response shape remain unchanged.

| Query | Proposed values |
| --- | --- |
| page, limit | Positive integers, bounded to established caller needs; audit existing callers before imposing a limit |
| search | Trimmed bounded string; retain existing searchable fields |
| owner | Omitted for all; `me` resolved from authenticated req.user.id; explicit owner ID or unset filter |
| relationshipStage | NEW, CONTACTED, QUALIFIED, DISQUALIFIED, CUSTOMER, or unset |
| callStatus | Existing Prisma call_status enum, or unset |
| account | Explicit linked account ID or unset |
| sort | created_desc (default), created_asc, name_asc, name_desc, updated_desc |

Use validated allowlists, combine all predicates with authenticated tenant and soft-delete scope, and use a unique contact_id tiebreaker for stable pagination. Count and data queries share the same predicate. Invalid or repeated unsupported values receive a clear 400, not a widened query. Filter options must be obtained from already-authorized sources; do not grant access to users/accounts modules to populate a dropdown. No task data, migrations, new dependencies or access-policy changes.

UI: retain approved listing and motion; compact All/My views, one filter control and sort control, removable active filters, page reset on query changes, stale-result protection. Apply the same contract to the isolated fixture and add real HTTP integration tests for tenant/permission isolation, null filters, combined filters, stable ordering and malformed inputs. Recently added is a view only after a date window is agreed; do not invent time semantics.

## Evidence and review
- Baseline: ee9acfaa78c38a218c47c9b30b69916b7d8140d4
- Checks: NOT RUN — remote connector only; local git cannot resolve github.com in this environment.
- Acceptance evidence: Pending
- Independent review: Pending
- PR/integration: Pending

## Handoff
- Remaining work/blockers: CRM-003 accepted by user. First discovery implementation committed: bounded page/limit/offset, enum and sort validation, authenticated filters and contact-scoped searchable options; toolbar, active filters, fixture and negative/HTTP/browser coverage. Runtime/CI and independent review pending. Recently added view deferred until window agreed.
- Next authorized action: Verify CI, fix regressions, inspect local preview and review tenant isolation before acceptance.
- Updated: 2026-11-30
