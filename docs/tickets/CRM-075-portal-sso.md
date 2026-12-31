# CRM-075 — explicit tenant-bound VSPH portal sign-in

- Status: IN_REVIEW
- Feature/spec: [Portal SSO contract](../PORTAL_SSO_CONTRACT.md)
- Blocked by: independent portal broker integration acceptance before rollout
- Owner/session: portal integration specialist, isolated review only
- Branch/base revision: feat/crm-portal-sso from upstream 0d316b56d5522bcaea012e305d9613fc718b36c3
- Risk: high — authentication and tenancy

## Objective

An eligible portal user enters CRM for one explicit organization without re-entering credentials; actual native account, role, tenant, entitlement, module and action authorization stay authoritative.

## Scope and non-goals

Additive disabled-by-default code+PKCE client, explicit product-owned identity links, native session encryption and per-request introspection. No provisioning, role/grant changes, email, native platform superadmin SSO, existing account migration, live deploy or direct CRM sign-in cutover.

## Acceptance criteria

- [x] Correct native account/tenant, selected organization, one-time code and fixed destination; rejects incorrect identity, verifier, context or replay against controlled broker.
- [x] Native role, active status, CRM entitlement, module/action and tenant isolation authoritative on actual CRM API in isolated DB.
- [x] Revoked/unavailable portal binding denied; unchanged independent direct CRM login.
- [x] No raw portal binding in native payload; browser state/code cleanup and private configuration.
- [x] Actual portal broker and CRM browser/DB fixture passed; separate real two-MariaDB HTTP independent review passed. Maintainer release approval remains.

## Verification and handoff

16/16 backend focused and 13/13 frontend focused tests pass; Vite build passes. Real isolated MariaDB 11.8.9 bootstrap and native HTTP security fixture pass, using controlled loopback issuer. No credentials, existing accounts, production data or real email. Real portal broker + CRM Chromium /crm launch passed across two isolated MariaDBs; actual revoke/regrant, direct legacy login and unsolicited callback denial verified. Independent real broker/CRM HTTP QA passed, full non-DB backend 158 passed/14 DB skips, frontend 215/215, edge 9/9 and scoped ESLint clean. Hosted branch workflow covers synthetic fixture. Await maintainer review; no upstream merge or deployment.
