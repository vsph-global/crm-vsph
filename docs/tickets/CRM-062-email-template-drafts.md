# CRM-062 — Draft lifecycle and delivery protection

- Status: IN_PROGRESS
- Feature/spec: [Email template redesign](../email-templates-redesign.md)
- Blocked by: CRM-061 — CI 47080874675 SUCCESS at 8a482fc; maintainer authorized progression.
- Owner/session: Email template implementation session
- Branch/base revision: feat/email-templates-redesign / cdbaca158ff28deaaf966a86395e29d501f4a55d
- Risk: High

## Objective
Draft lifecycle and delivery protection as an independently verifiable outcome.

## Required reading
- [AGENTS.md](../../AGENTS.md)
- [ENGINEERING.md](../../ENGINEERING.md)
- [STATE.md](../../STATE.md)
- [PRODUCT.md](../../PRODUCT.md), [DESIGN.md](../../DESIGN.md), [CRM design](../../frontend/DESIGN.md)
- [Feature specification](../email-templates-redesign.md), relevant source and existing tests; select relevant vendored skills per AGENTS.

## Scope
Additive draft status, legacy records ready by default, saved blank/scaffold drafts, transition validation, prevent default/send selection and server-side delivery for incomplete drafts.

## Out of scope
No changes to onboarding/auth or existing historical email snapshots.

## Acceptance criteria
- [ ] Migration on populated isolated DB, both delivery paths deny drafts, cross-tenant/role denial, defaults atomic, legacy API compatible.

## Verification plan
Node 22; frontend focused node tests, scoped lint, build, Playwright isolated fixture and existing relevant regressions. Backend full tests and isolated populated/empty DB migration tests where affected. Keyboard, reduced motion and visual checks. Record actual results; rollback by scoped revert, preserve additive schema where needed until separately reviewed.

## Evidence and review
- Baseline: cdbaca158ff28deaaf966a86395e29d501f4a55d
- Checks: NOT RUN locally; fresh branch CI pending.
- Acceptance evidence: Additive READY/DRAFT enum migration; explicit management listing, ready-only legacy listing and selectors; save incomplete drafts, explicit promotion validation, transactional default protection, scoped contact/campaign/test-send guards and HTTP/DB/browser regressions. Historical snapshots unchanged. Default demotion requires explicit confirmation and false flag; no production schema action authorized. Blank draft receives Untitled template label. Campaign payloads without template_id remain permitted as independent custom messages; no provenance enforcement on copied text. Fresh CI pending.
- Independent review: Pending
- Integration: Pending

## Handoff
- Next authorized action: Verify fresh CI including isolated migration and delivery denial; no next slice authorized.
- Updated: 2026-12-03
