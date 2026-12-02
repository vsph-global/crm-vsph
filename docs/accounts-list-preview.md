# Accounts listing preview (CRM-022)

From the fork feature branch, run `npm ci` and `npm run dev` in frontend. Open http://localhost:5173/dev/accounts-preview (use the actual Vite port). Use a fresh browser profile without existing CRM localStorage: the untouched legacy Account form reads localStorage for owner defaults.

This Vite DEV-only route mounts the real Accounts page and V2 shell, with a synthetic identity and 28 fictional records. All API requests are intercepted by the preview adapter; unsupported requests fail closed. Search, paging, existing details, page CSV and fixture deletion are supported. Create/edit form writes and related-module operations are intentionally disabled in this initial listing preview; coordinate full form acceptance with CRM-012 on the separate creation-experience branch.

Options: ?clean=1 hides the preview controls; ?empty=1 provides an empty list; ?error=1 fails the first listing request and allows retry. Reload resets data.

Checks: `node --test tests/account-list.test.mjs tests/accounts-preview.test.mjs`; scoped lint, build, browser checks and visual acceptance pending. No production requests or writes authorized.

Relationship scenarios: `?clean=1&relationships=contacts` (contact-only access), `?clean=1&relationships=none` (account-only access), `?clean=1&relationships=unavailable` (aggregate failure). Default preview shows both metrics with synthetic counts.

CRM-025: choose Excel or CSV from Export page / Export selected. Read-only preview (`relationships=none`) can select and export but cannot delete. `?clean=1&failDelete=1` simulates a one-time failure for Meridian Industries; select it and Apex Technologies to test partial deletion and retry.

Detail deep link: `?clean=1&account_id=preview-account-1`. Use `&relationships=none` to verify denied relationship tabs; use an unknown ID to test return from the unavailable state.

## Flat Account Detail follow-up

Approved follow-up to PR #22; branch fix/flat-account-detail, baseline c574a8f. Use http://localhost:5173/dev/accounts-preview?clean=1&account_id=preview-account-1&detail=full to view synthetic populated account properties, addresses, contact, opportunity, member account and activity. Existing preview defaults and list behaviors remain unchanged. Add &relationships=none for restricted relationships; remove &detail=full for the original fixture. The shell uses the existing exact #F8FAFC token only for /v2/accounts?account_id=..., and account detail sections have transparent surfaces, no card radius/shadow, and restrained dividers. Buttons, transient menus and modals retain their existing treatment. The Accounts list and its tables are not redesigned. Tests cover canvas and sections, tab contents, permission boundaries, list return and 360/768/1440/1920 layouts. Local runtime not available to this session; CI and visual acceptance pending. No backend, dependency, migration, authorization or deployment changes.

## Account Detail visibility hotfix

Production report after PR #23: account content mounted, computed display none, zero dimensions on `.ad-content`; API cache validation returned 304. Browser cosmetic filtering is the leading explanation, not yet directly confirmed by inspecting the browser's matched rule. Replace all four advertising-like class tokens with `account-detail-*` names. No layout or backend contract changes. Regression simulates the legacy selectors being hidden with `display:none !important` and asserts visible account content, heading and related contact. This simulates the reported condition rather than running Brave itself. Branch `fix/account-detail-cosmetic-filter`, base `db06318`. CI and production smoke pending.
