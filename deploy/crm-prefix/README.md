# CRM prefix edge release

This Worker is the exact edge module deployed for the path-only CRM pilot on 29 December 2026. It is separate from the application's root Pages deployment and the future portal/access gateway.

## Released revision

- Worker: `vsph-crm-prefix-pilot`
- Version: `810cee2a-d404-4de1-9d6c-445994aa5185`
- Deployment: `adbf7f86-9ae1-4c0a-bd39-299ad902fadb`
- Route: `app.vsph.in/crm*` (exact segment guard in Worker; query strings supported).
- Frontend artifact source: `d98909e34f36ba207e5100b439d1524caca9ab9e`.
- Worker module SHA-256: `95547cb2c3d9511936e152fe5af58c63429f0b2979476a330040cf4aa784c1ab`.

Observed at release: 21 live HTTP checks passed, including asset hashes, /crm/ routing, unauthenticated /crm/api/users/me 401 JSON and OPTIONS 204. Existing root/legacy CRM, LMS and marketing responses, Pages deployment and DNS were unchanged. No workers.dev or preview endpoint was enabled. Authenticated production flows and tenant DB cases were not validated live; fixture browser tests used synthetic data.

## Rebuild and test

Use Node 22 and the locked frontend dependencies; from the repository root:

```sh
out="$(mktemp -d)"
(cd frontend && npm ci && VITE_BASE_PATH=/crm/ VITE_API_URL=/crm npm run build -- --outDir "$out/dist")
CRM_ASSET_DIR="$out/dist" node --test deploy/crm-prefix/worker.test.mjs
```

An independent checkout rebuilt all seven deployed frontend files byte-for-byte using the locked dependencies; the manifest recipe below reproduced every upload-session path/hash/size. Four dependency-free Node suites passed against both deployed and rebuilt assets, with mocked origin requests. They check host/path boundaries, legacy pass-through, asset/deep-link behavior, raw signed requests and query/header forwarding, cookie privacy, cache policy, API error statuses and unexpected redirects. Run the application's dual-build Playwright suite separately; a local test is not a deployed integration test.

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

4. Upload a version with the module and asset set, verify the settings, and keep public preview/subdomain disabled. For an initial release use an inactive Worker until validation, then attach only the approved route. The [Cloudflare route rule](https://developers.cloudflare.com/workers/configuration/routing/routes/) ends in `*` to match query strings, so code must guard the actual path. Do not replace `app.vsph.in/*`. A version upload is not a deployment.

## Smoke and rollback

- Before/after compare /, /v2/login, /V2/login, root email logo, /crm-news, /lms and apex vsph.in against known baseline.
- Verify /crm?source=pilot%2Bpath redirects GET/HEAD to /crm/?source=pilot%2Bpath; /crm/ and deep navigation return HTML with prefixed assets; compare actual asset hashes/MIME and missing-asset 404.
- Verify unauthenticated /crm/api/users/me returns 401 JSON, no-store, no redirect. Check preflight and malformed/incorrect API casing. Do not submit real credentials, mutation requests or invitations for a smoke.
- On regression remove only the new route or restore the verified previous Worker version; confirm the original Pages/legacy and marketing baseline. Keep the prior version and artifacts available.

The Render backend is still the existing upstream release. Outbound invitations/welcome links remain its existing root links until a separately approved backend/config release; those links stay served by Pages. This pilot adds no new tenant policy, independent app authentication replacement, portal grants, direct-origin protection, SSO, LMS behavior, DNS or backend changes. Prefixes are not browser security isolation.
