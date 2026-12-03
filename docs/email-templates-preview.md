# Email templates local preview

CRM-059 initial library slice. From frontend on feat/email-templates-redesign: npm ci; npm run dev. Open http://localhost:5173/dev/email-templates-preview (use the Vite port shown); append ?clean=1 for screenshot, ?empty=1, ?error=1, ?role=viewer, ?failSave=1, ?long=1 for scenarios. Real application component and shell, synthetic identity and 17 representative fixtures (15 built-in names, custom and nonempty scaffold). HTML is representative, not actual production data or final redesign. CRUD is in-memory only, reset on reload, unknown endpoints fail closed. No backend or token required. Recipient rendering and saved blank drafts are later tickets.

Verification: node --test tests/email-template-library.test.mjs tests/template-creation.test.mjs; npm run build; scoped lint; npx playwright test --config=playwright.email-templates.config.mjs; existing contact browser suite. Never use real recipient data in fixtures.
