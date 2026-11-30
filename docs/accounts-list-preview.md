# Accounts listing preview (CRM-022)

From the fork feature branch, run `npm ci` and `npm run dev` in frontend. Open http://localhost:5173/dev/accounts-preview (use the actual Vite port). Use a fresh browser profile without existing CRM localStorage: the untouched legacy Account form reads localStorage for owner defaults.

This Vite DEV-only route mounts the real Accounts page and V2 shell, with a synthetic identity and 28 fictional records. All API requests are intercepted by the preview adapter; unsupported requests fail closed. Search, paging, existing details, page CSV and fixture deletion are supported. Create/edit form writes and related-module operations are intentionally disabled in this initial listing preview; coordinate full form acceptance with CRM-012 on the separate creation-experience branch.

Options: ?clean=1 hides the preview controls; ?empty=1 provides an empty list; ?error=1 fails the first listing request and allows retry. Reload resets data.

Checks: `node --test tests/account-list.test.mjs tests/accounts-preview.test.mjs`; scoped lint, build, browser checks and visual acceptance pending. No production requests or writes authorized.

Relationship scenarios: `?clean=1&relationships=contacts` (contact-only access), `?clean=1&relationships=none` (account-only access), `?clean=1&relationships=unavailable` (aggregate failure). Default preview shows both metrics with synthetic counts.

CRM-025: choose Excel or CSV from Export page / Export selected. Read-only preview (`relationships=none`) can select and export but cannot delete. `?clean=1&failDelete=1` simulates a one-time failure for Meridian Industries; select it and Apex Technologies to test partial deletion and retry.

Detail deep link: `?clean=1&account_id=preview-account-1`. Use `&relationships=none` to verify denied relationship tabs; use an unknown ID to test return from the unavailable state.
