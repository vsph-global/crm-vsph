# Opportunities listing preview

Run from frontend with npm run dev; open /dev/opportunities-preview (add ?clean=1 for normal shell, ?empty=1, ?error=1, ?readonly=1 for state variants). 28 synthetic records; memory router, development-only session and API adapter. No real token or localStorage mutation; unknown endpoints fail closed. Fixture deletion is memory-only; form writes deliberately disabled. Verify the actual CRM form with isolated backend separately. Browser command: npx playwright test --config=playwright.opportunities.config.mjs. No production data.
