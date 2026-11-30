# CRM-028 — Opportunity commercial context

- Status: BLOCKED
- Feature/spec: [Opportunities listing](../opportunities-list-redesign.md)
- Blocked by: CRM-026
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
- Checks: NOT RUN — local Git DNS failure; remote source and regression tests authored.
- Acceptance and independent review: Pending.
- PR/integration: Pending.

## Handoff
- Next authorized action: Verify blocking ticket evidence before implementation.
- Updated: 2026-11-30
