# Team workspace preview

Run frontend `npm ci` and `npm run dev`. Open `/dev/team-preview?clean=1` on Vite's local origin. Query variants: `role=owner`, `role=employee`, `empty=1`, `error=1`. Synthetic fixture, memory router and existing fail-closed preview API adapter; no real identity, backend or email. Review screenshots from branch workflow. Browser test: `npx playwright test --config=playwright.team.config.mjs` (pinned runner as in CI). Before/after visual acceptance pending.
