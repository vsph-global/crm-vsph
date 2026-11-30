# CRM-023 — Account discovery and personal views

- Status: IN_REVIEW
- Feature/spec: [Accounts listing](../accounts-list-redesign.md)
- Blocked by: None — CRM-022 CI passed and user authorized progression
- Owner/session: Accounts redesign session
- Branch/base revision: feat/accounts-redesign / f59a9ff5c10d73a7d230f1d9863e48e76d613a59
- Risk: high

## Objective
Account discovery and personal views for BDEs and organization administrators.

## Required reading
- [AGENTS.md](../../AGENTS.md)
- [ENGINEERING.md](../../ENGINEERING.md)
- [STATE.md](../../STATE.md)
- [Accounts specification](../accounts-list-redesign.md)
- [Contacts reference](../contacts-list-redesign.md)

## Scope
Add bounded server-side search, type/status/industry/owner filters, personal views and deterministic sorting; preserve existing list consumers and tenant scope.

## Implemented contract
- Preserve GET /api/accounts response shape, default page=1 and limit=50 for existing consumers. Inspect call sites before enforcing maximum limit or rejecting unknown legacy parameters.
- Add optional sort=created_desc|created_asc|name_asc|name_desc|updated_desc, status=ACTIVE|INACTIVE, type (supported persisted values including COMPETITER, plus unset), owner=me or scoped user ID, industry=scoped ID or unset. Derive me and tenant from req.user, not browser tenant IDs. Owner is required in schema; no unassigned view.
- Expand search to account_code and country, retaining name, city and industry behavior. Match displayed location fallback where practical. Stable account_id tie-breaker; bounded scalar query inputs and consistent count predicates.
- GET /api/accounts/filter-options before /:id, with ACCOUNTS VIEW grant, bounded searchable owner/industry values scoped to live visible accounts. No cross-tenant relation labels. Test empty options, invalid kind, and permissions.
- Reuse Contacts toolbar style, account-specific fields and chip labels, page/selection reset, retry and stale-response suppression. Fixture options and sorting must model the API semantics. Browser tests cover compound filters on records beyond page one.

## Out of scope
Global shell, account detail redesign, form redesign (CRM-010–021), role-policy changes, new dependencies, schema migrations and production deployment.

## Acceptance criteria
- [ ] Combined filters apply across the dataset.
- [ ] invalid input returns 400.
- [ ] no cross-tenant data.
- [ ] legacy callers retain compatibility.
- [ ] Applicable regression and visual checks recorded.

## Verification plan
Node 22; frontend npm ci, scoped ESLint, npm run build, focused account tests and isolated Playwright coverage at 360/768/1440px; existing Contacts regressions for shared changes. Backend npm test and isolated permission/tenant checks for API changes. Synthetic data only.

## Evidence and review
- Baseline: f59a9ff5c10d73a7d230f1d9863e48e76d613a59
- Checks: new query/fixture/HTTP/browser tests authored; execution pending. Prior foundation CI passed, not evidence for this slice.
- Acceptance evidence: source includes authenticated scoped list predicates, bounded option endpoints, personal views, compound filters and sorting, preview fixture parity. Runtime evidence pending.
- Independent review: Pending
- PR/integration: Pending

## Handoff
- Remaining work/blockers: Run fresh CI, check HTTP and browser evidence, inspect rendered layout and obtain review. Legacy unknown query params intentionally ignored; known malformed scalars reject with 400.
- Next authorized action: Verify CRM-023 and resolve findings before later dependent work.
- Updated: 2026-11-30
