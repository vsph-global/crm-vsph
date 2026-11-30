# Dashboard redesign — local preview

The preview uses the existing V2 dashboard layout and navbar, React, Vite, Lucide, existing brand tokens and scoped CSS. No production dashboard route or backend controller is replaced before visual approval. The new presentation components are separate from synthetic fixtures; the fixture period is anchored to 30 November 2026. Calls, pitches, completed tasks and created opportunities are period totals; pipeline is a current open-stage snapshot. Comparisons are equal prior windows. All figures and accounts are fictional; production availability and attribution are not approved.

## Run

From the frontend directory on feat/dashboard-redesign, use Node 22, npm ci, then npm run dev. Open http://localhost:5173/dev/dashboard-preview. Use role=admin or scenario=empty, restricted, loading, error in the query string. Other navbar destinations show an outside-scope message. Preview search returns no matches; it never contacts a backend. Refresh demonstrates a local state transition; completing tasks updates only in-memory fixtures.

## Verification

Run node --test tests/dashboard-preview.test.mjs, npm run build, npm run lint (record inherited findings separately), and the isolated browser suite npx playwright test --config=playwright.dashboard.config.mjs after installing the repository's documented test runner (@playwright/test@1.56.1, no manifest/lock change) and Chromium. Verify the built application redirects the unauthenticated /dev/dashboard-preview path to login and does not emit DashboardPreview/dashboardPreviewFixtures in the production module graph. Browser visual review at 1920, 1440, 768 and 390 widths remains required.

The source was authored via the GitHub connector because the execution container could not resolve github.com; local npm install, application build, lint, production isolation and browser tests were not executed here. Pure JavaScript model checks were executed against the functions used to generate the committed fixture and model. Independent review and human visual approval remain pending. No production integration, deployment, ticket or PR is authorized by this preview.

## Local evidence reported on 30 November 2026

At 213c6d4, the developer reported: dependency installation succeeded; npm run dev started Vite at localhost:5173; Node dashboard tests 3/3 passed; Vite production build passed with a chunk-size warning; repository lint reported 96 errors and 10 warnings, including one dashboard-specific react-refresh/only-export-components error. Playwright dashboard tests passed 6/6 (13.5s), after a no-save runner installation changed installed dependency versions. The stage constants were subsequently separated into a plain JS module to address the new lint error; the fix requires fresh scoped lint and build/browser verification. Use npm ci to restore locked dependencies before the build; verify the production bundle excludes preview modules and the preview route redirects to login. Visual inspection and approval remain pending. No dependency or lockfile changes are part of this fix.
