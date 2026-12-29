# CRM path-prefix readiness (CRM-074)

This is Phase 2 of the approved shared-domain proposal. The standalone app remains the default. A separately authorized path-only pilot was released at /crm on 29 December 2026; see the [recorded edge release and rollback](../deploy/crm-prefix/README.md). This does not implement portal authorization.

## Build and environment contract

Use the checked-in lockfiles with Node 22. From `frontend/`:

| Deployment | VITE_BASE_PATH | VITE_API_URL |
| --- | --- | --- |
| Existing standalone | unset or `/` | existing API origin, or explicit empty string for same-origin /api |
| Namespaced CRM | `/crm/` (also accepts `/crm`) | `/crm` (default for this build) |

Example local artifact build (set EXISTING_CRM_API_BASE with the existing approved standalone API base, or leave it explicitly empty only for an existing same-origin API setup):

```sh
npm ci
out="$(mktemp -d)"
VITE_BASE_PATH=/ VITE_API_URL="$EXISTING_CRM_API_BASE" npm run build -- --outDir "$out/root"
VITE_BASE_PATH=/crm/ VITE_API_URL=/crm npm run build -- --outDir "$out/crm"
```

Do not place two builds in the same output directory. Vite config, router basename and runtime logos use one base; internal route names remain /v2/* and /superadmin/*. API endpoint strings already start with /api, so /crm/api is not the API base. A namespaced build rejects a mismatched API base rather than silently sending an authenticated request outside the namespace.

Backend environment for the prefixed link rollout:

- `CORS_ORIGINS=https://app.vsph.in` — exact browser origin (scheme, hostname and optional port), never a path. List other explicitly required origins during migration if necessary. Invalid entries don't grant access.
- `INVITATION_BASE_URL=https://app.vsph.in/crm` — explicit absolute public link base for invite and direct-account welcome links. A trailing slash is normalized; existing root links remain valid. The server rejects malformed effective public link configuration before starting. The legacy FRONTEND_URL fallback is unchanged for invitations/CORS; use the two explicit settings above to avoid ambiguity.
- Existing origin, API, session, entitlement, integration signing and database configuration remain unchanged. No second /crm mount is added to Express.

Use root-base mode for existing DEV previews; their synthetic routing and fixtures remain development-only. The /crm/ build is for the public path deployment.

## Routing contract (path-only pilot and future gateway)

Route by exact case-sensitive path segments, in the following precedence. The released edge pilot handles only lowercase /crm and its descendants. Existing Pages continues to serve every other path as before; the broader portal/LMS reservations and origin/grant controls below describe the future gateway, not new restrictions on legacy routes. Keep the public URL; do not send browsers to an exposed origin URL.

| Public path | Transition handling |
| --- | --- |
| /crm/api or /crm/api/* | Every method (including OPTIONS) proxies to the existing backend. Strip exactly /crm; preserve suffix, query, method, raw body, Authorization, relevant signature headers, status, response headers and content type. No blanket redirect or SPA fallback. |
| /crm | GET/HEAD temporary redirect to /crm/ with query intact (or serve the matching UI); do not redirect writes. |
| /crm/assets/* and exact public image/favicon paths | Serve files from the prefixed build; missing files return 404, not index.html. |
| /crm/* application routes | Serve prefixed build index.html for navigation/refresh. Keep the public path and query. |
| /api or /api/* | Legacy API compatibility using unchanged path/method/body/status, not a redirect. Keep only as long as expressly required. |
| /v2, /v2/*; /superadmin, /superadmin/*; /accept-invite; /dashboard, /contacts, /accounts, /opportunities, /projects, /campaigns, /tasks | Initially serve the root-base artifact rebuilt from this change; existing route aliases, including legacy UI casing such as /V2/login, still work. When root becomes the portal, approved GET/HEAD-only compatibility redirects can preserve the complete original path and query under /crm. Do not redirect API writes. Retire only after link/session/rollback verification. |
| /assets/*, legacy exact favicon/logos | Root artifact while legacy UI serves; keep exact old public /vsph-logo-email.png alias for historical emails and template HTML even after UI retirement. Do not rewrite stored/sent HTML. Public image routes only, no authenticated data. |
| /lms, /lms/* | Reserved for LMS; never forwarded to CRM. |
| / | Existing root CRM during transition; later separately authorized portal. |
| /CRM/*, /crmfoo/*, other unmatched paths | No case-insensitive CRM or API fallback. Reject malformed/ambiguous path variants (including encoded separators/traversal), and handle each separately reserved application. |

Actual origin hosting determines how the gateway reaches a static artifact (e.g. strip /crm internally if its artifact is physically served from its root, but preserve /crm in the public browser URL). Keep SPA fallbacks separate from API and missing-asset routing. Host/cache only immutable hashed static files publicly; bypass shared caching of authentication and authenticated API responses. Preserve application response semantics and raw signed integration bodies. Protect origin bypasses and implement gateway identity/grants before making portal access a security boundary; route prefixes are not security isolation. A legacy route must not bypass future access enforcement. No frontend hosting/production routing config is tracked here; the existing keep-alive workflow references a Render backend /health endpoint only.

The local test gateway in `frontend/tests/crm-path-prefix.gateway.mjs` demonstrates the route contract using two local production artifacts and an independent synthetic backend. It is not production hosting code. Its 401/403 cases verify forwarding and non-HTML errors, not real tenant database authorization.

## Session compatibility and rollback

Keep existing CRM storage keys and server auth unchanged. Existing tokens at the same origin remain available after moving into /crm; CRM sign-out removes explicit CRM-owned identity/profile/preferences rather than clearing all origin storage. Sibling applications must use distinct keys; shared origin browser storage, XSS, cookies, and CSRF risks remain separate production design/review concerns. Existing app entitlement/tenant/module checks remain mandatory. No assertion of completed portal authorization or single sign-on.

Deploy the root artifact independently first; retain the previous confirmed standalone origin and old API routes. Then pilot the prefixed artifact/gateway routing without changing application or DB auth. If runtime checks fail, route CRM traffic back to the unchanged origin and stop issuing prefixed links until recovered; already-issued links should continue to resolve. Do not expose otherwise private origin access as a rollback.

## Local verification

- Backend: locked dependencies, Prisma generate/validate, unit tests. Database cases need explicitly verified isolated database and RUN_DB_TESTS=1.
- Frontend: `npm run test:creation-release`, scoped lint and root/prefixed production build. Existing CI pins @playwright/test@1.56.1 (separate temporary install) and Chromium. `npx playwright test --config=playwright.crm-prefix.config.mjs` exercises dual builds, local synthetic API proxy, login, direct refresh, invitations, assets, logout, root aliases and reserved paths; no production network, data or email.
- Existing /v2/login smoke remains useful on standalone mode. Before actual deployment, independently validate real app access and gateway rules with isolated approved pilot tenants and direct-origin tests; phase 3 portal authorization is a separate milestone.
