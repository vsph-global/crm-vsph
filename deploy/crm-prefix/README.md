# CRM prefix edge release

The first path-only CRM pilot was deployed on 29 December 2026. This directory now contains the approved follow-up candidate (legacy read redirects and temporary coming-soon root), which is separate from the future portal/access gateway.

## First released revision (before this candidate)

- Worker: `vsph-crm-prefix-pilot`
- Version: `810cee2a-d404-4de1-9d6c-445994aa5185`
- Deployment: `adbf7f86-9ae1-4c0a-bd39-299ad902fadb`
- Route: `app.vsph.in/crm*` (exact segment guard in Worker; query strings supported).
- Frontend artifact source: `d98909e34f36ba207e5100b439d1524caca9ab9e`.
- Original Worker module SHA-256 (retained at commit 740fd1b8): `95547cb2c3d9511936e152fe5af58c63429f0b2979476a330040cf4aa784c1ab`.

Observed at release: 21 live HTTP checks passed, including asset hashes, /crm/ routing, unauthenticated /crm/api/users/me 401 JSON and OPTIONS 204. Existing root/legacy CRM, LMS and marketing responses, Pages deployment and DNS were unchanged. No workers.dev or preview endpoint was enabled. Authenticated production flows and tenant DB cases were not validated live; fixture browser tests used synthetic data.

## Follow-up transition candidate

Use the same static asset set and runtime metadata; only the Worker script changes. [routes.candidate.json](routes.candidate.json) is an explicit route inventory, not an apply script. Keep the existing CRM route; add only the listed exact host/path routes after separate authorized version staging. Do not create a hostname-wide route.

- GET/HEAD exact root / serves a temporary, semantic, no-store VSPH coming-soon document with a single existing CRM link. No external resources, login form, application grants, LMS link, or launcher implementation. Existing root Pages deployment is preserved beneath the route. An exact Cloudflare route may not match root URLs with query strings: test root query independently and report any legacy fallback; do not broaden the hostname route.
- GET/HEAD legacy /v2, /V2, /superadmin sections and exact /accept-invite and v1 aliases (including a trailing slash) redirect temporarily with 307, keeping the complete incoming path and query after /crm. Sibling paths that merely share a prefix, API paths, /lms, other hosts and non-read methods are not redirected. Existing prefixed asset/API handling is unchanged. Legacy hidden/authenticated pages still require existing CRM backend authorization; no portal grants are implemented.
- The old root SPA used client-side routing; legacy network redirects alone could not guarantee its internal navigation moved users. The coming-soon root route gives a distinct temporary landing page, and the final launcher is a separate project.

Before attaching any new route, smoke the new version on the current /crm route (without enabling workers.dev/previews). After attaching, verify exact root plus query, root HEAD, one incoming GET/HEAD legacy URL from each route family, exact path/query in Location, prefixed target, legacy sibling fallback, bare /api not redirected, 401 protected CRM API/no records, old public email logo, LMS and apex unchanged. Do not use real credentials or mutations. Remove only newly added routes and restore the prior verified Worker version if the follow-up fails; leave Pages/DNS and the original /crm route intact.

## Legacy login retirement candidate

This follow-up retires only the unprefixed `/v2/login` and `/V2/login` families (including role aliases). GET/HEAD redirects temporarily to the exact root `/` with no query, so legacy login links no longer open CRM sign-in. The namespaced `/crm/v2/login`, invitation links with tokens, other legacy routes, methods, DNS, and assets remain unchanged. Existing Worker routes suffice; no hostname-wide route is needed. Deploy only after this candidate is merged into upstream main and approved; smoke legacy login variants, the canonical login and invitation routing, the exact root, and API status/cache behavior. The current root query-string limitation still applies to direct requests to `/?…`.

## Rebuild and test

Use Node 22 and the locked frontend dependencies; from the repository root:

```sh
out="$(mktemp -d)"
(cd frontend && npm ci && VITE_BASE_PATH=/crm/ VITE_API_URL=/crm npm run build -- --outDir "$out/dist")
CRM_ASSET_DIR="$out/dist" node --test deploy/crm-prefix/worker.test.mjs
```

An independent checkout rebuilt all seven deployed frontend files byte-for-byte using the locked dependencies; the manifest recipe below reproduced every upload-session path/hash/size. Four base suites passed against both deployed and rebuilt assets; seven suites pass for the follow-up candidate including legacy reads/method guards and the temporary root, using mocked origin requests. They check host/path boundaries, legacy pass-through, asset/deep-link behavior, raw signed requests and query/header forwarding, cookie privacy, cache policy, API error statuses and unexpected redirects. Run the application's dual-build Playwright suite separately; a local test is not a deployed integration test.

## Deploy or update only with release approval

1. Confirm the VSPH account, current Worker/version/route, and Pages/DNS baseline. Do not add a custom domain, change DNS, replace Pages, publish a second public endpoint, or change the apex or LMS.
2. Use the existing team's approved Cloudflare workflow (current Cloudflare CLI or direct Workers upload API). Use [metadata.template.json](metadata.template.json) as the runtime metadata: physical asset base `/`, ASSETS binding, Worker-first, no implicit HTML redirects or missing-asset fallback. The Worker strips /crm itself. Add only the short-lived assets completion token at `assets.jwt` during upload; never commit it.
3. For [direct asset upload](https://developers.cloudflare.com/workers/static-assets/direct-upload/), send every file under the built dist using root-relative paths, content hashes and byte sizes, then upload requested buckets with the correct MIME types (HTML, JavaScript, CSS, PNG). The following produces an upload-session manifest without moving assets into the repository:

   ```sh
   node --input-type=module - "$out/dist" > "$out/assets-manifest.json" <<'JS'
   import { createHash } from 'node:crypto';
   import { readdir, readFile } from 'node:fs/promises';
   import { join } from 'node:path';
   const root = process.argv[2], manifest = {};
   async function walk(dir = '') {
     for (const entry of await readdir(join(root, dir), { withFileTypes: true })) {
       const path = dir ? dir + '/' + entry.name : entry.name;
       if (entry.isDirectory()) await walk(path);
       else if (entry.isFile()) {
         const bytes = await readFile(join(root, path));
         manifest['/' + path] = { hash: createHash('sha256').update(bytes).digest('hex').slice(0, 32), size: bytes.length };
       }
     }
   }
   await walk();
   console.log(JSON.stringify({ manifest }, null, 2));
   JS
   ```

4. Upload a version with the module and asset set, verify the settings, and keep public preview/subdomain disabled. Reuse current assets only if the most recently uploaded asset configuration is verified identical (otherwise re-upload the same manifest). The [Cloudflare route rule](https://developers.cloudflare.com/workers/configuration/routing/routes/) ends in `*` to match query strings, so code guards the actual paths; the root route intentionally has no wildcard. Do not replace `app.vsph.in/*`. A version upload is not a deployment.

## Smoke and rollback

- For the follow-up, root and direct legacy UI reads intentionally change as described above. Compare the root email logo, /crm-news, /lms and apex vsph.in against the unchanged baseline.
- Verify /crm?source=pilot%2Bpath redirects GET/HEAD to /crm/?source=pilot%2Bpath; /crm/ and deep navigation return HTML with prefixed assets; compare actual asset hashes/MIME and missing-asset 404.
- Verify unauthenticated /crm/api/users/me returns 401 JSON, no-store, no redirect. Check preflight and malformed/incorrect API casing. Do not submit real credentials, mutation requests or invitations for a smoke.
- On a follow-up regression remove only the candidate added routes and restore the previous verified Worker version, keeping the existing /crm route. For a full pilot rollback remove /crm* separately with approval. Confirm the legacy Pages and marketing baseline. Keep the prior version and artifacts available.

The Render backend is still the existing upstream release. Outbound invitations/welcome links remain its existing root links until a separately approved backend/config release; those links stay served by Pages. This pilot adds no new tenant policy, independent app authentication replacement, portal grants, direct-origin protection, SSO, LMS behavior, DNS or backend changes. Prefixes are not browser security isolation.

## Optional organization-main automatic frontend deployments

The `CRM portal SSO validation` GitHub Actions workflow can deploy the existing
`vsph-crm-prefix-pilot` Worker only after the **same** official `vsph-global/crm-vsph` main-push CI
run passes its required jobs. This is opt-in. Forks, pull requests, feature
branches and older commits cannot deploy. Configure the following as the
repository/account owner; do not put credentials into source or chat:

1. Review the workflow and merge it into organization `main`. In GitHub
   Settings → Environments, create `cloudflare-frontend-production` and
   restrict deployment branches to `main`. Where desired, require a reviewer
   for the first deployment, then remove that requirement for automatic
   deployment after verification. Do not change the account's paid plan.
2. In Cloudflare, verify the existing Worker and account IDs. Create a separate
   expiring API token for that exact Worker, using
   [Individual Worker Editor](https://developers.cloudflare.com/workers/authorization/workers/)
   and only the required permission to read/version/upload/deploy the existing
   Worker. Do not grant account-wide Workers administration, route/DNS write,
   KV/R2 write or access to sibling applications. Cloudflare's asset-upload
   endpoint still documents legacy account-level permission names; the actual
   narrowly scoped token must be validated during the first approved deploy.
   If Cloudflare refuses an asset upload, keep the workflow disabled and ask
   the account owner to resolve the scope. Do not broaden the token by default.
3. In that GitHub environment set variables `CLOUDFLARE_ACCOUNT_ID` and
   `CLOUDFLARE_WORKER_ID` to the verified IDs, and secret
   `CLOUDFLARE_WORKER_API_TOKEN` to the token. These are independent per
   repository. The runtime secret (if any) remains in the existing Cloudflare
   Worker; never copy it into GitHub. Restrict access to the production environment.
4. In GitHub Settings → Secrets and variables → Actions → Variables, set
   **repository variable** `CLOUDFLARE_FRONTEND_AUTO_DEPLOY` = `true` only when
   all three items above are complete. Re-run all jobs for the current main
   push (or let the next reviewed main push run). Leave Native Cloudflare
   Builds/Git auto-deployment disconnected for this Worker to avoid a second
   uncoordinated publisher. Review the first deployment's logs before relying
   on unattended deployment. Rotate API tokens before expiry.

CI builds exactly the canonical prefix (`VITE_BASE_PATH=/crm/ VITE_API_URL=/crm`), retains only the tested
artifact from the current run, and installs pinned Wrangler without a production
token. The deploy job verifies the target Worker identity, active version,
runtime, bindings and protected API before staging a new version. Upload uses
no-bundle with additional module discovery disabled, existing variables/secrets
retained, and no routes, DNS, custom domains or public previews configured.
The existing version must remain active until the staged metadata and latest
main SHA are verified. After promotion, it checks the public `/crm/v2/login`
HTML and actual entry asset bytes against the tested build and confirms the
unauthenticated API remains denied. A failed smoke restores the previous
verified version only if the candidate is still active; an unrelated
concurrent deployment is never intentionally overwritten.

To pause auto-deployment, unset `CLOUDFLARE_FRONTEND_AUTO_DEPLOY` before the next
main push. Cancel any pending deployment job separately and do not interrupt a
promotion in progress. Rotate/revoke its environment secret if necessary. A
production rollback remains a Worker **version** operation, not a route or
secret change. This is frontend/gateway delivery only; it does not change Render,
portal SSO settings or database migrations.

Native [Workers Builds](https://developers.cloudflare.com/workers/ci-cd/builds/configuration/)
can deploy from an existing Worker connected to Git, but normally publishes
on the selected branch's push rather than waiting on these independent CI jobs.
It may also require broader generated credentials. This gated approach keeps
the current Worker and existing CI as the release authority.
