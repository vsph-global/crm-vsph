# Local Contacts listing preview

Run from the feature branch `feat/contacts-redesign`:

```powershell
cd frontend
npm ci
npm run dev
```

Open **http://localhost:5173/dev/contacts-preview** (use the port Vite prints if 5173 is occupied).
For a clean screenshot without test controls, append `?clean=1`.

This mounts the actual Contacts page and V2 application shell using the existing development-only ContactPreview wrapper, memory router, synthetic session and in-memory API. No sign-in, backend, database or token is required. The 28 fictional contacts exercise pagination, missing fields, long content, owners and all relationship stages. Search, copy, export, create/edit/delete and opening contact details use existing application controls; mutations affect only fixtures and reset on reload. Other CRM modules are outside scope. The existing /dev/contact-preview continues to open the original four-record detail fixture.

The preview route is gated by Vite DEV; normal production routing and server authorization are unchanged. No API requests may escape the fixture adapter while in the preview. Never enter real customer information.

Verification: `npm run test:contact-preview`, `npm run test:contact-browser`, `npm run lint:contact`, `npm run build`. Browser and build checks have not been executed in this session.
