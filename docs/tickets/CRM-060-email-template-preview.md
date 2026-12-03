# CRM-060 — Interactive recipient preview

- Status: IN_REVIEW
- Feature/spec: [Email template redesign](../email-templates-redesign.md)
- Blocked by: CRM-059 — green CI at ebafdcc; maintainer explicitly authorized progression.
- Owner/session: Email template implementation session
- Branch/base revision: feat/email-templates-redesign / cdbaca158ff28deaaf966a86395e29d501f4a55d
- Risk: High

## Objective
Interactive recipient preview as an independently verifiable outcome.

## Required reading
- [AGENTS.md](../../AGENTS.md)
- [ENGINEERING.md](../../ENGINEERING.md)
- [STATE.md](../../STATE.md)
- [PRODUCT.md](../../PRODUCT.md), [DESIGN.md](../../DESIGN.md), [CRM design](../../frontend/DESIGN.md)
- [Feature specification](../email-templates-redesign.md), relevant source and existing tests; select relevant vendored skills per AGENTS.

## Scope
List and split views, safe full-screen HTML/text preview, desktop/mobile, raw/sample values and blank/scaffold states. Reuse sandbox and verify no network, navigation or send.

## Out of scope
No persisted drafts or delivery redesign.

## Acceptance criteria
- [ ] All templates and incomplete unsaved content previewable.
- [ ] focus, loading, error, retry.
- [ ] sandbox and malicious markup regression.

## Verification plan
Node 22; frontend focused node tests, scoped lint, build, Playwright isolated fixture and existing relevant regressions. Backend full tests and isolated populated/empty DB migration tests where affected. Keyboard, reduced motion and visual checks. Record actual results; rollback by scoped revert, preserve additive schema where needed until separately reviewed.

## Evidence and review
- Baseline: cdbaca158ff28deaaf966a86395e29d501f4a55d
- Checks: CI [47075352547](https://github.com/ThunderKhan/crm-vsph/actions/runs/47075352547) SUCCESS at 647e3d4; both jobs passed. Local runtime NOT RUN.
- Acceptance evidence: list eye action and split selection, synthetic/raw and HTML/text, fullscreen dialog and focus restoration, blank/partial unsaved preview, bounded client-side rendering with existing sandbox/CSP, security and viewport regression tests authored; automated verification passed. Preview is an approximation, not send validation; unknown tokens retained with warning. No server or DB changes.
- Independent review: Pending
- Integration: Pending

## Handoff
- Next authorized action: Maintainer explicitly authorized CRM-061 after green CI; visual and independent review remain pending.
- Updated: 2026-12-03
