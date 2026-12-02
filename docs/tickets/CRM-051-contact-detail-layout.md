# CRM-051 — Contact detail layout and information architecture

- Status: IN_REVIEW
- Feature/spec: [contact-detail-redesign.md](../contact-detail-redesign.md)
- Blocked by: None
- Owner/session: ChatGPT
- Branch/base revision: feat/contact-detail-redesign / e0db406
- Risk: Standard

## Required reading
AGENTS.md, ENGINEERING.md, STATE.md, DESIGN.md, frontend/DESIGN.md, feature specification and preview documentation.

## Scope and acceptance
- [x] Header/highlights, tabs, grouped fields, sidebar, shell, skeleton and local preview implemented; scoped automated behavior regressions pass (see CI evidence).
- [x] Applicable initial automated checks and source review evidence recorded; independent and visual review pending.

## Out of scope
Backend, schema, API, permissions changes, unrelated modules and deployment.

## Verification and handoff
Node 22, locked install, build, strict contact lint, unit/preview/motion and browser tests. Local GitHub DNS blocked; runtime NOT RUN. Await visual and independent review. No later ticket execution until authorized. Updated 2026-12-02.

## Source checkpoint
Initial implementation commit 87551c58aaeb94d66658bfbcced1964157aac938 pushed on feature branch; compared with main, scoped source and docs only. Follow-up updates existing browser locators and geometry for approved default, adds header/scroll/permission preview assertions, and enables existing isolated CI on this branch. Build/lint/browser NOT RUN locally; CI and maintainer preview acceptance pending. Do not mark DONE. Next: verify CI and user preview before CRM-052.

## CI regression correction — 2026-12-02
Run [46873180475](https://github.com/ThunderKhan/crm-vsph/actions/runs/46873180475): backend, locked install, unit/preview/motion tests, production build, strict contact lint and full lint regression passed; browser 78/83, five failures. Correct popup placement relative to visible scrollport (unit and browser bounds checks), scope back navigation to the actual record breadcrumb, retain valid existing mailto output, and use explicit Activity deep links for dashboard activity entry points. No tests skipped, no timeouts increased, no forced clicks. Fresh push-triggered run required; status remains IN_REVIEW until results and visual review.

## Automated checkpoint accepted for next ticket
Run [46874868724](https://github.com/ThunderKhan/crm-vsph/actions/runs/46874868724) SUCCESS at 54a30da0a7bd540e48e9414059f682865651a405: 69/69 frontend unit tests (32 workspace, 27 preview, 10 motion), 83/83 Chromium browser tests, 147/147 backend tests (1 DB, 146 full), build and both lint gates passed; 51 unchanged legacy lint findings. Maintainer authorized proceeding to CRM-052. Layout automated checkpoint satisfied; final visual acceptance, independent review and integration remain outstanding. Keep IN_REVIEW, not DONE.

## Integrated verification evidence
CI [46881377980](https://github.com/ThunderKhan/crm-vsph/actions/runs/46881377980) SUCCESS at `6710f871fc873a14b522be7bc5e5ac43a6edf555`. Layout and interaction regressions included: 88/88 browser, 70/70 frontend unit and 147/147 backend checks. Implementation evidence recorded; maintain IN_REVIEW until explicit visual acceptance and independent review/integration.
