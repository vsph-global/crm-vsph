# Flat interface redesign — approved 2026-12-02

Scope: organization dashboard and contact detail (not Accounts or Contacts listing). Account detail screenshot is the visual reference. Its middle canvas is RGB(248,250,252), #F8FAFC, matching the reference bg-slate-50. The scoped semantic token crm-flat-workspace encodes the exact hex rather than depending on Tailwind's OKLCH slate palette. Preserve shell navigation, page-specific scrolling, tables, controls, status treatments, all metric definitions, routes, API contracts and authorization. No global card override, backend, schema, new dependencies or production deploy.

Use transparent, borderless content sections, shared slate-50 canvas, contact-style uppercase metric labels and clear values; align groups with restrained separators and maintain existing chart/record interactions. Reuse existing development-only populated fixtures; no production data. Existing table rules remain untouched. Apply scoped styles to dashboard and contact workspace, not dialogs, menus or list pages.

Tickets CRM-044–047 (CRM-043 reserved for deferred Tasks calendar per STATE.md). Dashboard and contact implementation may proceed independently after the shared canvas decision is approved; no runtime dependence between pages. Responsive and release gates depend on both.

Acceptance: computed canvas rgb(248,250,252); content panels transparent with zero enclosing borders/radius/shadows; functional controls/tables unchanged; populated and adverse states; widths 360/768/1440/1920, keyboard/reduced motion, no horizontal overflow; build/lint and existing browser regressions; independent review and maintainer preview approval before integration. Rollback: revert branch commits, no migration.

Reference: [dashboard integration](dashboard-redesign/INTEGRATION.md), [dashboard preview](dashboard-redesign/PREVIEW.md), [contact preview](contacts-list-preview.md), root design/engineering instructions. No metric policy change.
