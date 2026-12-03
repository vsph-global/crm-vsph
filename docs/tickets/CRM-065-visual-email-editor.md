# CRM-065 — Controlled visual editor and safe upgrades

- Status: IN_REVIEW
- Feature/spec: [Email template redesign](../email-templates-redesign.md)
- Blocked by: CRM-061, CRM-062, CRM-064 — required CI checkpoints passed; maintainer authorized progression.
- Owner/session: Email template implementation session
- Branch/base revision: feat/email-templates-redesign / cdbaca158ff28deaaf966a86395e29d501f4a55d
- Risk: High

## Objective
Controlled visual editor and safe upgrades as an independently verifiable outcome.

## Required reading
- [AGENTS.md](../../AGENTS.md)
- [ENGINEERING.md](../../ENGINEERING.md)
- [STATE.md](../../STATE.md)
- [PRODUCT.md](../../PRODUCT.md), [DESIGN.md](../../DESIGN.md), [CRM design](../../frontend/DESIGN.md)
- [Feature specification](../email-templates-redesign.md), relevant source and existing tests; select relevant vendored skills per AGENTS.

## Scope
Controlled headings, paragraphs, images, CTA, divider, signature, header/footer; HTML fallback, explicit before/after upgrade and recoverable original.

## Out of scope
No lossless arbitrary HTML conversion promise or automatic tenant rewrites.

## Acceptance criteria
- [ ] Block/source fidelity for supported formats, preserve unsupported custom HTML, permission and concurrency safeguards, rollback/export, default and reference integrity.

## Verification plan
Node 22; frontend focused node tests, scoped lint, build, Playwright isolated fixture and existing relevant regressions. Backend full tests and isolated populated/empty DB migration tests where affected. Keyboard, reduced motion and visual checks. Record actual results; rollback by scoped revert, preserve additive schema where needed until separately reviewed.

## Evidence and review
- Baseline: cdbaca158ff28deaaf966a86395e29d501f4a55d
- Checks: CI [47129087861](https://github.com/ThunderKhan/crm-vsph/actions/runs/47129087861) SUCCESS at 0bd322e: backend 156/156; full frontend 196/196; template browser 21/21; contact browser 88/88. Local runtime NOT RUN.
- Acceptance evidence: Eight bounded controlled block types with deterministic HTML/plain text and exact versioned round-trip; fixed HTTPS URLs, escaped authored text, HTML source fallback. Unsupported existing HTML can only create a separately confirmed, non-default draft using existing VIEW/CREATE grants and an exact snapshot under tenant lock; original/default/references preserved. Ordinary studio updates send an optional snapshot guard. Original and candidate previews, raw original export and cancel path. Existing HTML conversion intentionally not lossless; candidate starts from at most 38 plain-text paragraphs, with manual review. No schema migration; delivery removes editor metadata and escapes controlled HTML personalization; legacy rendering unchanged. Identical bounded renderer modules for separately deployed frontend/backend with parity tests. Unit, database, HTTP and browser regressions authored. Visual/independent review and exact-head CI pending.
- Independent review: Pending
- Integration: Pending

## Handoff
- Next authorized action: Maintainer authorized CRM-066; visual/independent review and integration remain pending.
- Updated: 2026-12-03
