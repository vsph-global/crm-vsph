# Opportunities listing preview

Run from frontend with npm run dev; open /dev/opportunities-preview (add ?clean=1 for normal shell, ?empty=1, ?error=1, ?readonly=1 for state variants). 28 synthetic records; memory router, development-only session and API adapter. No real token or localStorage mutation; unknown endpoints fail closed. Fixture deletion is memory-only; form writes deliberately disabled. Verify the actual CRM form with isolated backend separately. Browser command: npx playwright test --config=playwright.opportunities.config.mjs. No production data.

Audit variants: &failDelete=1 for a retryable partial delete; &unknownDelete=1 for a response lost after deletion; &opportunity_id=preview-opportunity-1 for a direct detail entry. Activity is fixture-only and empty. Review production-like create/edit and desktop Excel separately against an isolated backend.
