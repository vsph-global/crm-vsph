# Projects listing preview

From frontend run npm ci then npm run dev. Open /dev/projects-preview (Vite development only), with ?clean=1, ?empty=1, ?error=1, or ?readonly=1. Use synthetic memory router with real Projects component, V2 shell and fail-closed API adapter. No backend, production data, authentication token or real persistence. Create/edit writes are intentionally blocked; actual CRUD smoke tests require an isolated backend. Test at 360, 768, 1440 px, keyboard focus/escape, selection, retry and reduced motion. Run node --test tests/project-list.test.mjs and npx playwright test --config=playwright.projects.config.mjs after installing the existing pinned Playwright runner per ENGINEERING.md. Actual visual acceptance pending.

Discovery preview: choose Active or Inactive, open Filter, combine Inbound, Mumbai and date-to 2026-11-10. Two records should remain, both outside the first unfiltered page. Sort project date earliest; Example project 25 precedes 21. Clear filters and verify status Not set matches the nullable fixture. Exercise invalid dates and reduced motion. These are expected results until browser CI confirms them.

Relationship preview: add &relationships=contacts, &relationships=opportunities, &relationships=unavailable or &readonly=1 to ?clean=1. Atlas has 2 contacts and 1 open opportunity; Meridian has zero. Unavailable is shown as a dash, not zero.

Selection/export: choose a project and export selected CSV/XLSX, or clear selection and export current page. Readonly permits export, not deletion. Add &failDelete=1 to simulate one failed deletion of Meridian, then retry. Synthetic only.
