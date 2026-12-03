# CRM-064 — Professional HTML email redesign

- Status: IN_PROGRESS
- Feature/spec: [Email template redesign](../email-templates-redesign.md)
- Blocked by: CRM-060 — CI 47075352547 SUCCESS; maintainer authorized progression after CRM-063 CI 47088963463.
- Owner/session: Email template implementation session
- Branch/base revision: feat/email-templates-redesign / cdbaca158ff28deaaf966a86395e29d501f4a55d
- Risk: High

## Objective
Professional HTML email redesign as an independently verifiable outcome.

## Required reading
- [AGENTS.md](../../AGENTS.md)
- [ENGINEERING.md](../../ENGINEERING.md)
- [STATE.md](../../STATE.md)
- [PRODUCT.md](../../PRODUCT.md), [DESIGN.md](../../DESIGN.md), [CRM design](../../frontend/DESIGN.md)
- [Feature specification](../email-templates-redesign.md), relevant source and existing tests; select relevant vendored skills per AGENTS.

## Scope
Redesign all 15 built-ins plus proposed employee/organization starter examples; fluid outer width, readable content, meaningful CTA with valid destinations only, HTML and plain-text parity; secure reset only if real workflow exists.

## Out of scope
No production reseed, live send or unsupported CTA variables.

## Acceptance criteria
- [ ] Preview all variants.
- [ ] responsive table/inline styling, real HTTPS destinations or non-button alternative, no fabricated reset flow.
- [ ] test contact and campaign rendering.

## Verification plan
Node 22; frontend focused node tests, scoped lint, build, Playwright isolated fixture and existing relevant regressions. Backend full tests and isolated populated/empty DB migration tests where affected. Keyboard, reduced motion and visual checks. Record actual results; rollback by scoped revert, preserve additive schema where needed until separately reviewed.

## Evidence and review
- Baseline: cdbaca158ff28deaaf966a86395e29d501f4a55d
- Checks: Exact-head CI pending; connector-only, local runtime and test-first red execution NOT RUN.
- Acceptance evidence: Redesigned fifteen canonical seed definitions with preserved names and default; separate employee/organization starter examples (DEV-only drafts, not seeded). Fluid presentation tables, inline brand styling, semantic headings, alt text, shared HTML/text content, fixed HTTPS destinations for four intent-specific CTAs. Password Reset is assistance only; no token or reset link. DEV catalog snapshot parity, all-template browser preview and direct contact/campaign rendering regressions authored. Existing stored records, seed guard, invitation/auth routes and delivery behavior untouched. Actual email-client and independent visual review pending.
- Independent review: Pending
- Integration: Pending

## Handoff
- Next authorized action: Verify fresh CI; retain review requirements, then await maintainer authorization for CRM-065.
- Updated: 2026-12-03
