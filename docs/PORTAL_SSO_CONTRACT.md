# CRM — VSPH portal single sign-in (isolated review)

Additive, disabled-by-default authorization-code bridge. Does not provision accounts, email invitations, synchronize entitlements, modify tenant data or replace existing password sign-in. Do not enable on a live service until the matching portal broker, explicit identity links, ingress and negative staging checks are independently accepted.

## Exact protocol and security boundaries

- Portal launcher opens /crm/v2/portal-sso?organization_id=<positive decimal portal organization ID> for a configured SSO integration. A standalone CRM local build uses /v2/portal-sso. Browser reads fixed nonsecret config through GET /api/auth/portal/config (public prefix /crm/api). The SPA generates random state and PKCE S256 challenge; state, verifier, selected organization and creation time are transient CRM-namespaced sessionStorage, consumed once within five minutes.
- Exact callback /crm/v2/portal-sso/callback (or /v2/portal-sso/callback for standalone local build). Strip the code from browser history immediately. Verify/consume state and post JSON {code,code_verifier,organization_id} to /api/auth/portal/exchange with the exact callback Origin. No user-supplied issuer, native user/tenant ID, role or arbitrary redirect accepted.
- CRM server uses fixed configured issuer, audience vsph-crm, exact callback and separate client secret via Basic + URL-encoded authorization_code request to /portal-api/sso/token. Exact issuer Origin, no credential redirects. Validate issuer, audience, subject, portal_organization, product_subject, product_organization, access token, response type and expiry. CRM checks selected organization.
- A CRM operator configures a **second product-owned explicit tuple** of portal subject, portal organization, existing CRM user and tenant IDs. No email/name match, implicit membership entitlement or portal-superadmin privilege transfer. A portal subject may link distinct native accounts in distinct organizations; one native CRM user can belong to only one link. Existing native user must be active, not deleted, password activated, in the exact active tenant and have active CRM entitlement. CRM platform SUPER_ADMIN SSO is deliberately excluded; existing platform password login remains.
- CRM returns its existing signed native session response with encrypted portal backchannel binding (AEAD, user-bound associated data). Raw portal token and client credential are never returned, stored in browser plaintext or logged. Session lifetime is no longer than either native CRM TTL or the portal binding TTL. Existing CRM native bearer/storage behavior is preserved.
- Every protected product API verifies native signature, password fingerprint, current user status, role, tenant, module and action using existing middleware; portal sessions additionally decrypt their binding and introspect fixed /portal-api/sso/introspect with Basic. Require exact live issuer/audience/subject/portal organization/product identity and valid expiry. Disabled, malformed, revoked or unreachable portal binding fails closed, never falls back to a legacy session. SSO always enforces CRM entitlement even if the legacy local bypass is configured.
- Portal owns session, grant and mapping epochs and must deny old bindings after revoke/regrant. CRM independently rechecks native link/tenant/role/entitlement each request. Direct native password sign-in remains an independent, expressly preserved path, not promised to be centrally revoked in this additive phase.

## Private local configuration

Server-side variables only; no secrets in repository or VITE variables. Values below are placeholders.

    CRM_PORTAL_SSO_ENABLED=true
    CRM_PORTAL_ISSUER=http://127.0.0.1:5173
    CRM_PORTAL_BACKCHANNEL_ORIGIN=http://127.0.0.1:8000
    CRM_PORTAL_CALLBACK_URL=http://127.0.0.1:5173/crm/v2/portal-sso/callback
    CRM_PORTAL_CLIENT_SECRET=<independent-random-base64url-secret-43-or-more-characters>
    CRM_PORTAL_LINKS_JSON=[{"subject":"<portal-user-id>","portal_organization":"<portal-organization-id>","product_subject":"<existing-crm-user-id>","product_organization":"<existing-crm-tenant-id>"}]

Explicit false or omission leaves legacy behavior unchanged. HTTP permitted only loopback local; production requires HTTPS for all origins. Use strong independent AUTH_TOKEN_SECRET. Build CRM VITE_BASE_PATH=/crm/ and VITE_API_URL=/crm with local gateway /portal-api and /crm/api separation. No new CRM schema/dependency/email or migration.

## Verification and release gate

- Backend focused: node --test tests/portal-sso.test.js tests/auth-security.test.js (16 passing).
- Frontend focused: node --test tests/portal-sso.test.mjs tests/login-response.test.mjs (13 passing); npm run build passing.
- Actual CRM route DB regression: RUN_CRM_PORTAL_DB_TESTS=1 node --test tests/portal-sso.http.db.test.js on a separate disposable loopback fixture using the CRM guarded local bootstrap. All 17 migrations reconciled; actual HTTP regression passed against MariaDB 11.8.9 and controlled loopback issuer. Verified product tenant A contact read and crafted tenant B denial, actual native module/action/platform boundaries, code replay, bad verifier/organization/subject/tenant, native entitlement suspension even with legacy local bypass, revocation, no password/account provisioning, direct login unchanged. No live data or email.
- Real cross-service Chromium verification passed against two disposable MariaDB databases and the actual portal broker: /crm prefix launch landed on native dashboard with exact identity; state/code removed; same-tenant contact permitted, foreign tenant/module/action denied; actual portal revoke/regrant permanently denied old native SSO bearer, legacy direct login remained available; unsolicited callback denied. Independent real two-database HTTP review passed: two native tenant mappings for one portal subject, same-email decoy ignored, direct contact/search cross-tenant and role/module/action denial, native entitlement/lifecycle checks, portal revoke/restore, and broker outage fail-closed while legacy direct login remained available. Full non-DB backend suite 158 passed/14 DB skips (separate native DB fixture passed), frontend 215 passed, edge callback/API/assets 9 passed, targeted frontend lint clean. Hosted branch workflow added for synthetic verification. Maintainer review and production rollout approval still required. Check authorization code one-use, exact callback and referrer redaction, grant/session/mapping revocation including revoke/regrant, no raw credentials in audit/logs, native data authorization. Before activation, verify actual customer links, credentials, callback/public issuer, TLS, provider access-log treatment of codes, and release/rollback readiness.

Rollback: disable CRM feature and restore legacy launcher destination. Old portal-origin CRM sessions fail closed; direct CRM password sign-in remains available.
