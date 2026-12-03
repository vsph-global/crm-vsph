# CRM-064 — Professional HTML email redesign

- Status: IN_REVIEW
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
- Checks: CI [47095523307](https://github.com/ThunderKhan/crm-vsph/actions/runs/47095523307) at 51e57cc: frontend SUCCESS; backend Full backend regression FAIL (152/154 passed). Existing auth HTTP direct-create notification expected one provider call but got zero; employee-security direct-account mail threw Unsupported built-in email destination. Shared btn helper incorrectly applied catalog allowlist to configured invitation/login URLs. Separate catalog allowlist from shared validated HTTPS/loopback HTTP links; escape href and render notification text without literal markup. Existing assertions unchanged; add URL and mocked one-time invitation regressions. Fresh CI [47100929367](https://github.com/ThunderKhan/crm-vsph/actions/runs/47100929367) SUCCESS at a83dd22; both jobs passed. Local runtime NOT RUN.
- Acceptance evidence: Redesigned fifteen canonical seed definitions with preserved names and default; separate employee/organization starter examples (DEV-only drafts, not seeded). Fluid presentation tables, inline brand styling, semantic headings, alt text, shared HTML/text content, fixed HTTPS destinations for four intent-specific CTAs. Password Reset is assistance only; no token or reset link. DEV catalog snapshot parity, all-template browser preview and direct contact/campaign rendering regressions authored. Existing stored records, seed guard, invitation/auth routes unchanged; shared notification rendering compatibility restored in remediation. Actual email-client and independent visual review pending.
- Independent review: Pending
- Integration: Pending

## Handoff
- Next authorized action: Maintainer authorized CRM-065 after green CI. Independent/visual review and integration remain pending.
- Updated: 2026-12-03
