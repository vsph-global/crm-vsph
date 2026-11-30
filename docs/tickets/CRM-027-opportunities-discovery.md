# CRM-027 — Opportunity discovery and personal views

- Status: IN_REVIEW
- Feature/spec: [Opportunities listing](../opportunities-list-redesign.md)
- Blocked by: None — CRM-026 CI 46420472960 passed and progression authorized
- Owner/session: Opportunities redesign session
- Branch/base revision: feat/opportunities-redesign / 3cc49c0521ad023ab7527ff6b73ef17f01f50433
- Risk: high

## Objective
Opportunity discovery and personal views for BDEs and organization administrators.

## Required reading
- [AGENTS.md](../../AGENTS.md)
- [ENGINEERING.md](../../ENGINEERING.md)
- [STATE.md](../../STATE.md)
- [Specification](../opportunities-list-redesign.md)
- [Accounts reference](../accounts-list-redesign.md)

## Scope
Server-side bounded filters, search, My opportunities, stable sorting, legacy consumer compatibility.

## Contract
- Legacy page=1 and limit=20; max limit 1000 and offset 1000000; stable ID tie-breaker. Unknown legacy parameters ignored (never apply tenant IDs from browser).
- discovery=1 expands search to scoped owner and authorized live account name. Legacy search remains name-only. Stage supports actual enum and unset. owner=me uses authenticated ID; explicit owner/account filters scoped to tenant. Account filter/options require ACCOUNTS VIEW. No platform-wide linked options; no policy expansion.
- closeFrom/closeTo YYYY-MM-DD, inclusive UTC calendar days, reject reversed/invalid dates. Sort created asc/desc, name asc/desc, updated desc, close asc/desc. Counts and page use same predicate.
- Filter options route before :id; bounded 50+1 results with stable sort. Legacy response shape preserved; corrupt/deleted related labels suppressed on list; discovery hides account/contact labels without their VIEW grants. Detail authorization review remains CRM-028.
- UI uses approved segmented views, filter reveal and active chips; page/selection reset; no extra motion libraries.

## Out of scope
Global shell, form redesign (CRM-013), role policy changes, schema migrations, new dependencies and deployment.

## Acceptance criteria
- [ ] Dataset-wide compound filters
- [ ] invalid inputs rejected
- [ ] scoped options
- [ ] no tenant leakage
- [ ] legacy callers unchanged.

## Verification plan
Node 22; focused Node tests, scoped ESLint, frontend build, Chromium at 360/768/1440, Contacts/Accounts regressions, isolated backend tests, independent review, maintainer visual acceptance.

## Evidence and review
- Baseline: 3cc49c0521ad023ab7527ff6b73ef17f01f50433
- Checks: NOT RUN locally; source, query unit tests, isolated HTTP and browser regression authored; CI [46422246973](https://github.com/ThunderKhan/crm-vsph/actions/runs/46422246973) at 8187fa7 SUCCESS; user authorized CRM-028. Review and visual release acceptance pending.
- Acceptance and independent review: Pending.
- PR/integration: Pending.

## Handoff
- Next authorized action: CRM-028 authorized; preserve release review.
- Updated: 2026-11-30
