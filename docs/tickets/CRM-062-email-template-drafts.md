# CRM-062 — Draft lifecycle and delivery protection

- Status: IN_REVIEW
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
- Checks: CI [47083000395](https://github.com/ThunderKhan/crm-vsph/actions/runs/47083000395) at 217c73e: focused/full frontend unit tests, build, production fixture exclusion, contact lint, full lint regression gate, both browser suites, backend regression, empty database bootstrap, populated pre-draft upgrade and Prisma schema parity PASS. Scoped Email Templates ESLint FAIL: one pre-existing react-hooks/set-state-in-effect finding in CampaignEmailComposer.jsx, newly exposed by including the composer in the strict scope. Replace synchronous effect preference restoration with guarded lazy state initializers; persist inline template creation through the existing preference handler. Ready-only fetch remains fresh on every opening. No lint rule or test changes. Fresh CI [47087139482](https://github.com/ThunderKhan/crm-vsph/actions/runs/47087139482) SUCCESS at 815ec80; local runtime NOT RUN.
- Acceptance evidence: Additive READY/DRAFT enum migration; explicit management listing, ready-only legacy listing and selectors; save incomplete drafts, explicit promotion validation, transactional default protection, scoped contact/campaign/test-send guards and HTTP/DB/browser regressions. Historical snapshots unchanged. Default demotion requires explicit confirmation and false flag; no production schema action authorized. Blank draft receives Untitled template label. Campaign payloads without template_id remain permitted as independent custom messages; no provenance enforcement on copied text. Initial functional and migration gates passed; lint remediation verified by fresh CI; independent and visual review pending.
- Independent review: Pending
- Integration: Pending

## Handoff
- Next authorized action: Maintainer authorized CRM-063 after green CI; retain IN_REVIEW until independent/visual review and integration.
- Updated: 2026-12-03
