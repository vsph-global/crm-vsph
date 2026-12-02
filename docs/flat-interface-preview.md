# Flat interface — populated local preview

Branch: feat/flat-interface-redesign. Use Node 22 and the locked frontend install.

```powershell
cd D:\Projects\crm-vsph
git fetch origin --prune
git switch --track origin/feat/flat-interface-redesign
cd frontend
npm ci
npm run dev
```

- Dashboard organization view: http://localhost:5173/dev/dashboard-preview?role=admin
- Dashboard employee view: http://localhost:5173/dev/dashboard-preview
- Full contact detail: http://localhost:5173/dev/contact-preview?scenario=full&clean=1
- Minimal contact: http://localhost:5173/dev/contact-preview?scenario=minimal
- Long contact: http://localhost:5173/dev/contact-preview?scenario=long
- Dashboard empty/restricted/loading/error/read-only: add scenario query parameter.

These existing preview adapters render the actual shared application components with fictional records and in-memory APIs, no backend or real email. The dashboard and contact fixture values remain unchanged. The contact preview already supports reset and write-failure simulation when clean=1 is omitted.

Verify in frontend: npm run build, npm run lint, npm run test:contact-workspace, npm run test:contact-preview, npm run test:contact-motion, node --test tests/dashboard-preview.test.mjs. Use the existing documented pinned Playwright runner installation and run npx playwright test --config=playwright.dashboard.config.mjs and npm run test:contact-browser. Compare visual states at 360, 768, 1440, 1920. Inspect focus, date controls, task completion, chart selection and contact activity/opportunity controls. Verify preview modules absent from production graph.

Source-only checkpoint: direct GitHub clone is blocked by DNS in execution container, so local install/build/browser checks and screenshots have not run. No hosted preview/deployment. Existing fixtures reused rather than creating sample data in production. The branch uses an explicit #F8FAFC workspace token so computed color is exact, independent of the Tailwind slate palette. No PR, merge, or deploy.

## CRM-046 verification checkpoint
Maintainer accepted both previews and requested next ticket. Existing dashboard-release-validation workflow now triggers on this feature branch (no manual dispatch or deployment). Added geometry, keyboard and reduced-motion checks at 360/768/1440/1920 for admin dashboard and full/long contacts. Await CI evidence; no application presentation changes in this checkpoint.

## CRM-047 release review checkpoint
[CI 46834269805](https://github.com/ThunderKhan/crm-vsph/actions/runs/46834269805) SUCCESS at `6c014613e96847743050a3c8641d4a12d1a7fac0`: frontend and backend jobs succeeded, including dashboard/contact model regression, locked production build and dashboard preview isolation, strict scoped dashboard/contact lint, dashboard preview and mocked authenticated browser workflows, contact browser regression, login browser regression, Prisma validation/build, isolated MySQL migration parity, dashboard HTTP/DB and backend regression. Failure-artifact upload skipped as expected on success. Job/step conclusions verified via GitHub; exact test counts not retrieved.
The maintainer accepted both previews. See [release audit](flat-interface-release-audit.md) for reviewed scope, remaining gates and rollback. No new application changes in this documentation checkpoint.

## CRM-048 — Performance explorer
Same dashboard preview routes. Select Performance metric in the Performance overview heading; use 7D/30D/90D/custom, inspect point readouts and Chart data. Default calls retained. Restricted scenario exposes only Calls logged; empty scenario displays true zero. Admin/employee fixtures and mocked authenticated view use shared components. No new backend contract or dependencies. CI/visual verification pending.

## CRM-049 — Current work queue
Use http://localhost:5173/dev/dashboard-preview?scenario=large-queue&role=admin for twelve synthetic records, including overlapping overdue/high priority, future/no-date high priority and a completed record. Attention appears above reporting. Select attention filters, reveal five more tasks at a time, collapse, test completion/undo and Open Tasks. Existing restricted/read-only/empty scenarios remain. CI and visual verification pending.

## CRM-050 — Pipeline and deadlines
Use http://localhost:5173/dev/dashboard-preview?scenario=pipeline-deadlines (or add &role=admin). Synthetic employee pipeline totals 26 open opportunities, 7 closing soon across scope, earliest 5 returned, Unassigned stage present in full pipeline but absent from preview. Click Upcoming deadlines, compose stage and closing-soon filters, clear, and open Opportunities. No backend changes; exact count separate from limited preview. CI and visual verification pending.

## Final integrated review checkpoint
[CI 46844057516](https://github.com/ThunderKhan/crm-vsph/actions/runs/46844057516) SUCCESS at `cc964167b05e967a73450a89d415163317f29269`: frontend and backend jobs succeeded. Verified individual job/step conclusions for locked install/build, dashboard/contact/login model and browser regression, strict scoped lint, dashboard preview bundle isolation, Prisma validation/build, isolated MySQL bootstrap/migration repeat/schema parity, authenticated dashboard DB/HTTP integration and existing backend regression. Failure-artifact upload skipped as expected. Exact test counts and raw logs not retrieved.
The original flat previews were accepted; enhanced dashboard preview acceptance and separate review remain pending. See [integrated release audit](flat-interface-release-audit.md). No application changes in this checkpoint.
