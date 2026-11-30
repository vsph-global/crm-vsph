# CRM-028 — Opportunity commercial context

- Status: IN_REVIEW
- Feature/spec: [Opportunities listing](../opportunities-list-redesign.md)
- Blocked by: None — CRM-026 and CRM-027 CI passed; progression authorized
- Owner/session: Opportunities redesign session
- Branch/base revision: feat/opportunities-redesign / 3cc49c0521ad023ab7527ff6b73ef17f01f50433
- Risk: high

## Objective
Opportunity commercial context for BDEs and organization administrators.

## Required reading
- [AGENTS.md](../../AGENTS.md)
- [ENGINEERING.md](../../ENGINEERING.md)
- [STATE.md](../../STATE.md)
- [Specification](../opportunities-list-redesign.md)
- [Accounts reference](../accounts-list-redesign.md)

## Scope
Existing value/currency, close date, linked account/contact and next step; permission-aware relations and detail integration.

## Implementation contract
- Exact decimal display using stored three-letter currency code; zero distinct from missing; no currency conversion or aggregation.
- UTC calendar-day close date and urgency (overdue, today, within seven days) only for three known open stages; closed and unset stages have no urgency.
- Next step secondary text in the opportunity cell; related account/contact links to existing routes only with module VIEW and valid same-tenant live relation; hide related column if neither permission.
- Shared list/detail projection; legacy scalar same-tenant relation FKs retained for authorized editors to preserve existing form behavior, labels still require VIEW. Cross-tenant/deleted relation identifiers and labels redacted. No per-row queries.
- Existing detail layout retained; date/value format aligned, related links permission-gated, direct missing record and retry state, return preserves current listing query.
- Synthetic fixture and unit/browser/HTTP regressions.

## Out of scope
Global shell, form redesign (CRM-013), role policy changes, schema migrations, new dependencies and deployment.

## Acceptance criteria
- [ ] Correct date and currency semantics
- [ ] denied relations omitted
- [ ] no fabricated values
- [ ] no per-row waterfall
- [ ] deep links and return preserved.

## Verification plan
Node 22; focused Node tests, scoped ESLint, frontend build, Chromium at 360/768/1440, Contacts/Accounts regressions, isolated backend tests, independent review, maintainer visual acceptance.

## Evidence and review
- Baseline: 3cc49c0521ad023ab7527ff6b73ef17f01f50433
- Checks: NOT RUN locally; implementation and query/serialization/browser/isolated HTTP tests authored; CI [46425069285](https://github.com/ThunderKhan/crm-vsph/actions/runs/46425069285) at c60dd38 SUCCESS; user authorized CRM-029. Independent review and release visual acceptance pending.
- Acceptance and independent review: Pending.
- PR/integration: Pending.

## Handoff
- Next authorized action: CRM-029 authorized; retain independent release review.
- Updated: 2026-11-30
