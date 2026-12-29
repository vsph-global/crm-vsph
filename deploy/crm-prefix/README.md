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
