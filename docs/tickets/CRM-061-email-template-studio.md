# CRM-061 — Template studio and personalization

- Status: IN_REVIEW
- Feature/spec: [Email template redesign](../email-templates-redesign.md)
- Blocked by: CRM-060 — green CI at 647e3d4; maintainer authorized progression.
- Owner/session: Email template implementation session
- Branch/base revision: feat/email-templates-redesign / cdbaca158ff28deaaf966a86395e29d501f4a55d
- Risk: Standard

## Objective
Template studio and personalization as an independently verifiable outcome.

## Required reading
- [AGENTS.md](../../AGENTS.md)
- [ENGINEERING.md](../../ENGINEERING.md)
- [STATE.md](../../STATE.md)
- [PRODUCT.md](../../PRODUCT.md), [DESIGN.md](../../DESIGN.md), [CRM design](../../frontend/DESIGN.md)
- [Feature specification](../email-templates-redesign.md), relevant source and existing tests; select relevant vendored skills per AGENTS.

## Scope
Full-screen editor, live preview, variable reference and cursor insertion into subject/HTML/text, preserve custom HTML and default.

## Out of scope
No arbitrary HTML-to-block conversion or persistence changes.

## Acceptance criteria
- [ ] Dirty guard, focus, validation, saving lock, failure recovery, permission and existing creation regression.

## Verification plan
Node 22; frontend focused node tests, scoped lint, build, Playwright isolated fixture and existing relevant regressions. Backend full tests and isolated populated/empty DB migration tests where affected. Keyboard, reduced motion and visual checks. Record actual results; rollback by scoped revert, preserve additive schema where needed until separately reviewed.

## Evidence and review
- Baseline: cdbaca158ff28deaaf966a86395e29d501f4a55d
- Checks: CI [47079037625](https://github.com/ThunderKhan/crm-vsph/actions/runs/47079037625) at 2d37a99: backend, focused/full frontend unit tests, build, fixture exclusion, contact lint and new email browser suite PASS; scoped/full lint FAIL (9 react-hooks/refs findings in TemplateStudio), legacy contact browser FAIL (87 passed, 1 ambiguous Insert/Copy locator). Remediation: immutable state baseline, event-only refs via direct JSX handlers, distinct accessible action names, precise insertion locators retaining content/persistence assertions, new clipboard-only regression. Fresh CI [47080874675](https://github.com/ThunderKhan/crm-vsph/actions/runs/47080874675) SUCCESS at 8a482fc; local runtime NOT RUN.
- Acceptance evidence: Scoped full-screen source studio, grouped searchable shared variables, selection-aware insertion into three fields, optional debounced live split view and full preview, dirty close/reload/navigation protection, save lock, failure visibility, existing API and validation unchanged; browser/unit regression tests authored. Initial CI identified lint and legacy locator regressions; fix verified by CI; visual/independent review pending.
- Independent review: Pending
- Integration: Pending

## Handoff
- Next authorized action: Maintainer explicitly authorized CRM-062 after green CI; retain IN_REVIEW until visual/independent review and integration.
- Updated: 2026-12-03
