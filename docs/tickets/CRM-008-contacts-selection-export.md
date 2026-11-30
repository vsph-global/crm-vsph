# CRM-008 — Selection and export workflow

- Status: DONE
- Feature/spec: [Contacts listing](../contacts-list-redesign.md)
- Blocked by: None (CRM-005 accepted)
- Owner/session: Contacts redesign implementation session
- Branch/base revision: feat/contacts-redesign / ee9acfaa78c38a218c47c9b30b69916b7d8140d4
- Risk: standard

Ticket identity: formerly CRM-006 on the listing branch; renumbered after upstream PR #10 allocated CRM-003/004 to readable links and email attachments. Historical CI links retain their original meaning.

## Objective
Selection and export workflow for BDEs managing customer outreach.

## Required reading
- [AGENTS.md](../../AGENTS.md)
- [ENGINEERING.md](../../ENGINEERING.md)
- [STATE.md](../../STATE.md)
- [Contacts listing specification](../contacts-list-redesign.md)
- [Contact acceptance](../../log/contact-workspace-bde-acceptance.md)

## Scope
Refine selection scope, CSV export and safe bulk deletion; no new bulk reassignment or sending.

## Out of scope
Global shell, contact details redesign, role-policy changes, new dependencies and production deployment.

## Acceptance criteria
- [x] Selection semantics are predictable across pages and filters (unit and browser regressions).
- [x] Export explicitly describes scope and handles unsafe spreadsheet values (unit and download browser regressions).
- [x] Bulk delete confirms scope and handles partial failures (unit, browser and denied-delete HTTP regressions).

## Verification plan
Run frontend npm run lint:contact, npm run build, npm run test:contact-workspace, npm run test:contact-preview, npm run test:contact-motion and npm run test:contact-browser. Run relevant new tests and backend tests for API changes. Inspect isolated synthetic records at 360/768/1440px, keyboard navigation, reduced motion and denied actions.

## Evidence and review
- Baseline: ee9acfaa78c38a218c47c9b30b69916b7d8140d4
- Checks: CI [46362155129](https://github.com/ThunderKhan/crm-vsph/actions/runs/46362155129) at implementation commit `de08498f4d8db149dcd61f5322f4a97912faf662` SUCCESS. Frontend workspace 23/23, preview 17/17, motion 9/9, Chromium 31/31; production build, scoped lint and regression lint PASS (101 upstream vs 101 current; no new findings). Backend 75/75, focused contact HTTP 1/1, isolated DB and Prisma gates PASS. Subsequent 6c7cb87 is documentation-only. Local full checkout unavailable.
- Acceptance evidence: Implemented page-local deduplicated selection, VIEW-permitted selected/current-page export with scoped spreadsheet formula neutralization, per-record permission-preserving sequential deletion with explicit confirmation and failed selection retention, busy search lock and page reset. Added unit, browser download/partial failure and denied-delete HTTP regressions. No schema or new dependencies.
- Review: User explicitly approved CRM-008 on 2026-11-30. Separate independent release reviewer not available; high-risk permission-sensitive review and actual staging role/viewport checks remain pending before merge.
- PR/integration: Pending

## Handoff
- Remaining work/blockers: All four listing tickets implemented, CI green and user accepted. Independent release review and staging role/viewport checks remain pending. No migration, dependency change or deployment.
- Next authorized action: Submit upstream review PR after explicit PR authorization; do not merge or deploy until review is resolved.
- Updated: 2026-11-30

## Approved Excel export extension
User requested an additional genuine formatted XLSX download before PR. Preserve CSV and exactly its existing six-column data contract, current page/selection scope and VIEW gate. Single accessible format chooser; client-side only, no network retrieval. Workbook uses VSPH DESIGN.md navy/core-blue/grey/white and Inter, title/scope/date, frozen header, filter range, wrapped text, sized columns, subtle bottom borders without zebra stripes. All values explicit inline strings (no executable formulas or external links); CSV neutralization unchanged. Bounded dependency-free OOXML/stored ZIP writer for 1–20 records; no general spreadsheet engine. Added CRC/structure/literal-string unit assertions and real browser download regressions. Previous visual acceptance recorded; extension verification and user review pending. No schema, permissions, or dependencies changed. Do not merge/deploy until fresh review and CI.

Initial XLSX CI 46369599875: frontend model tests and production build passed, strict contact lint failed; removed control-character regex in favor of explicit XML-valid code point checks, made text alignment explicit, added XML-invalid-character coverage. Fresh CI pending. No lint rules suppressed.
