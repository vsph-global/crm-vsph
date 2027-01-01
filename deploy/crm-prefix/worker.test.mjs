import test from "node:test";
import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import { resolve } from "node:path";
import { handleRequest } from "./worker.mjs";

const host = "https://app.vsph.in";
const assetDir = resolve(process.env.CRM_ASSET_DIR || "dist");
const receivedAssets = [];
const env = { ASSETS: { async fetch(request) {
  const path = new URL(request.url).pathname;
  receivedAssets.push([path, request.method]);
  try {
    const data = await readFile(resolve(assetDir, "." + path));
    const type = path.endsWith(".html") ? "text/html" : path.endsWith(".js") ? "text/javascript" : path.endsWith(".css") ? "text/css" : "image/png";
    return new Response(request.method === "HEAD" ? null : data, { headers: { "Content-Type": type } });
  } catch { return new Response(null, { status: 404 }); }
}}};
const req = (path, init) => new Request(host + path, init);

test("route guard defers unrelated requests unchanged and rejects non-production host", async () => {
  const original = req("/crm-news?q=a%2Bb", { headers: { Cookie: "legacy=same-origin" } });
  const r = await handleRequest(original, env, async input => {
    assert.strictEqual(input, original);
    return new Response("legacy Pages");
  });
  assert.equal(await r.text(), "legacy Pages");
  assert.equal((await handleRequest(new Request("https://example.workers.dev/crm/"), env, () => assert.fail())).status, 404);
  for (const path of ["/crm%2Fapi/me", "/crm//api/me", "/crm/API/me", "/crm/api/%252fme"]) {
    assert.equal((await handleRequest(req(path), env, () => assert.fail())).status, 404);
  }
});

test("root mount redirects reads and serves actual prefixed assets and deep-link HTML", async () => {
  const r = await handleRequest(req("/crm?source=a%2Bb"), env, () => assert.fail());
  assert.equal(r.status, 307);
  assert.equal(r.headers.get("location"), host + "/crm/?source=a%2Bb");
  assert.equal((await handleRequest(req("/crm", { method: "POST", body: "x" }), env)).status, 405);
  for (const path of ["/crm/", "/crm/v2/login", "/crm/v2/contacts?contact_id=fixture%2Bcode", "/crm/accept-invite?token=a%2Bb"]) {
    const html = await handleRequest(req(path), env, () => assert.fail());
    assert.equal(html.status, 200);
    assert.equal(html.headers.get("cache-control"), "private, no-store");
    const body = await html.text();
    assert.match(body, /\/crm\/assets\//);
    for (const match of body.matchAll(/(?:src|href)="([^"]+\.(?:js|css|png))"/g)) {
      const file = await handleRequest(req(match[1]), env, () => assert.fail());
      assert.equal(file.status, 200);
      assert.notEqual(file.headers.get("content-type"), "text/html");
    }
  }
  const logo = await handleRequest(req("/crm/vsph-logo-email.png"), env, () => assert.fail());
  assert.equal(logo.status, 200);
  assert.equal(logo.headers.get("content-type"), "image/png");
  assert.deepEqual(Buffer.from(await logo.arrayBuffer()), await readFile(resolve(assetDir, "vsph-logo-email.png")));
  assert.equal((await handleRequest(req("/crm/assets/missing.js"), env)).status, 404);
  assert.equal((await handleRequest(req("/crm/unknown.png"), env)).status, 404);
  assert.equal((await handleRequest(req("/crm/accept-invite", { method: "POST", body: "x" }), env)).status, 405);
  const head = await handleRequest(req("/crm/v2/login", { method: "HEAD" }), env);
  assert.equal(await head.text(), "");
  assert.ok(receivedAssets.some(([path, method]) => path === "/index.html" && method === "HEAD"));
});

test("fixed API upstream receives exact body, method, query and signature without sibling cookies", async () => {
  const body = '{ "synthetic": true }\n';
  const original = req("/crm/api/integrations/example?x=a%2Bb", {
    method: "POST", body,
    headers: { Authorization: "Bearer fixture", Cookie: "portal=private; lms=private", "X-User-Id": "forged",
      "Content-Type": "application/json", "X-Integration-Key": "synthetic", "X-VSPH-Timestamp": "12345", "X-VSPH-Signature": "fixture-signature" },
  });
  const r = await handleRequest(original, env, async (target, init) => {
    assert.equal(target.href, "https://crm-vsph.onrender.com/api/integrations/example?x=a%2Bb");
    assert.equal(init.method, "POST");
    assert.equal(await new Response(init.body).text(), body);
    assert.equal(init.headers.get("authorization"), "Bearer fixture");
    assert.equal(init.headers.get("content-type"), "application/json");
    assert.equal(init.headers.get("x-integration-key"), "synthetic");
    assert.equal(init.headers.get("x-vsph-timestamp"), "12345");
    assert.equal(init.headers.get("x-vsph-signature"), "fixture-signature");
    assert.equal(init.headers.get("cookie"), null);
    assert.equal(init.headers.get("x-user-id"), null);
    assert.equal(init.redirect, "manual");
    assert.equal(init.cache, "no-store");
    return new Response("fixture denial", { status: 403, headers: { "Content-Type": "application/json",
      "Set-Cookie": "bad=1; Path=/", "Clear-Site-Data": '"storage"', "Cache-Control": "public, max-age=300" } });
  });
  assert.equal(r.status, 403);
  assert.equal(await r.text(), "fixture denial");
  assert.equal(r.headers.get("content-type"), "application/json");
  for (const name of ["cache-control", "cdn-cache-control", "cloudflare-cdn-cache-control"]) assert.match(r.headers.get(name), /no-store/);
  assert.equal(r.headers.get("set-cookie"), null);
  assert.equal(r.headers.get("clear-site-data"), null);
});

test("API preflights/statuses are not SPA, unexpected redirects and errors fail closed", async () => {
  const preflight = await handleRequest(req("/crm/api/users/me", { method: "OPTIONS",
    headers: { Origin: host, "Access-Control-Request-Method": "GET", "Access-Control-Request-Headers": "authorization" } }), env,
    async (target, init) => {
      assert.equal(target.pathname, "/api/users/me");
      assert.equal(init.method, "OPTIONS");
      assert.equal(init.headers.get("origin"), host);
      assert.equal(init.headers.get("access-control-request-method"), "GET");
      assert.equal(init.headers.get("access-control-request-headers"), "authorization");
      return new Response(null, { status: 204, headers: { "Access-Control-Allow-Origin": host } });
    });
  assert.equal(preflight.status, 204);
  assert.equal(preflight.headers.get("access-control-allow-origin"), host);
  for (const status of [401, 404, 500]) {
    const result = await handleRequest(req("/crm/api/users/me"), env, async () => Response.json({ success: false }, { status }));
    assert.equal(result.status, status);
    assert.equal(result.headers.get("content-type"), "application/json");
  }
  let calls = 0;
  const redirect = await handleRequest(req("/crm/api/users/me"), env, async () => {
    calls++;
    return new Response(null, { status: 302, headers: { Location: "https://elsewhere.invalid/" } });
  });
  assert.equal(calls, 1);
  assert.equal(redirect.status, 502);
  assert.equal(redirect.headers.get("location"), null);
  assert.equal((await handleRequest(req("/crm/api/users/me"), env, async () => { throw Error("fixture"); })).status, 502);
});

test("retired legacy login links lead only to the root launcher", async () => {
  const paths = [
    "/v2/login", "/v2/login/", "/V2/login", "/v2/LOGIN",
    "/v2/login/client", "/V2/login/admin", "/v2/login/employee",
    "/v2/login/superadmin",
    "/v2/login?next=a%2Bb&tag=x&tag=y",
    "/V2/login/client?source=old",
  ];
  for (const path of paths) {
    for (const method of ["GET", "HEAD"]) {
      const result = await handleRequest(req(path, { method }), env, () => assert.fail("legacy login read reached Pages"));
      assert.equal(result.status, 307, path);
      assert.equal(result.headers.get("location"), host + "/", path);
      assert.match(result.headers.get("cache-control"), /no-store/);
      const destination = await handleRequest(new Request(result.headers.get("location"), { method }), env, () => assert.fail());
      assert.equal(destination.status, 200);
      assert.equal(destination.headers.get("location"), null);
      if (method === "GET") assert.match(await destination.text(), /<h1>Coming soon<\/h1>/);
    }
  }
});

test("legacy UI reads redirect to the prefixed CRM without losing paths or queries", async () => {
  const paths = [
    "/v2/contacts/fixture%2Bcode?contact_id=x%2By",
    "/v2", "/v2/loginfoo", "/superadmin/tenants/fixture/users",
    "/accept-invite?token=fixture%2Btoken", "/accept-invite/",
    "/dashboard", "/contacts/", "/accounts", "/opportunities",
    "/projects", "/campaigns", "/tasks",
  ];
  for (const path of paths) {
    for (const method of ["GET", "HEAD"]) {
      const result = await handleRequest(req(path, { method }), env, () => assert.fail("legacy UI read reached Pages"));
      assert.equal(result.status, 307, path);
      assert.equal(result.headers.get("location"), host + "/crm" + path);
      assert.match(result.headers.get("cache-control"), /no-store/);
    }
  }
});

test("legacy route guards preserve siblings, non-UI and unsafe methods at Pages", async () => {
  for (const path of ["/api/users/me", "/lms", "/lms/v2/login", "/v2extra",
    "/V2beta/login", "/superadministrator", "/accept-invite-extra",
    "/accept-invite/unexpected", "/contacts-extra", "/accounts/extra",
    "/vsph-logo-email.png", "/crm-news"]) {
    const original = req(path);
    const result = await handleRequest(original, env, input => {
      assert.strictEqual(input, original);
      return new Response("legacy origin");
    });
    assert.equal(await result.text(), "legacy origin", path);
  }
  for (const method of ["POST", "PUT", "PATCH", "DELETE", "OPTIONS"]) {
    const original = req("/v2/login?x=1", { method, body: "fixture" });
    const result = await handleRequest(original, env, input => {
      assert.strictEqual(input, original);
      return new Response(null, { status: 405 });
    });
    assert.equal(result.status, 405);
    assert.equal(result.headers.get("location"), null);
  }
  for (const path of ["/v2//login", "/v2/%252flogin"]) {
    assert.equal((await handleRequest(req(path), env, () => assert.fail("ambiguous path reached origin"))).status, 404);
  }
});

test("only the exact public root serves the harmless coming-soon placeholder", async () => {
  for (const path of ["/", "/?source=fixture"]) {
    const result = await handleRequest(req(path), env, () => assert.fail("root read reached old Pages"));
    assert.equal(result.status, 200);
    assert.equal(result.headers.get("content-type"), "text/html; charset=utf-8");
    assert.match(result.headers.get("cache-control"), /no-store/);
    assert.equal(result.headers.get("set-cookie"), null);
    const html = await result.text();
    assert.match(html, /<h1>Coming soon<\/h1>/);
    assert.match(html, /href="\/crm\/v2\/login">Open existing CRM<\/a>/);
    assert.doesNotMatch(html, /<form|type="password"|href="\/lms|<script|<[^>]+(?:src|href)="https?:/i);
  }
  const head = await handleRequest(req("/", { method: "HEAD" }), env, () => assert.fail());
  assert.equal(head.status, 200);
  assert.equal(await head.text(), "");
  const original = req("/", { method: "POST", body: "fixture" });
  const fallback = await handleRequest(original, env, input => {
    assert.strictEqual(input, original);
    return new Response(null, { status: 405 });
  });
  assert.equal(fallback.status, 405);
  assert.equal(fallback.headers.get("location"), null);
});

test("SSO callback serves prefix SPA with no-store and no-referrer; exchange keeps exact JSON origin", async () => {
  const callback = await handleRequest(req("/crm/v2/portal-sso/callback?code=synthetic&state=fixture"), env, () => assert.fail());
  assert.equal(callback.status,200);
  assert.equal(callback.headers.get("cache-control"),"private, no-store");
  assert.equal(callback.headers.get("referrer-policy"),"no-referrer");
  assert.match(await callback.text(),/\/crm\/assets\//);
  const body=JSON.stringify({code:"fixture",code_verifier:"fixture",organization_id:"1"});
  const exchanged=await handleRequest(req("/crm/api/auth/portal/exchange",{method:"POST",body,headers:{
    "Content-Type":"application/json","Origin":host,"Cookie":"portal=fixture"
  }}),env,async(target,init)=>{
    assert.equal(target.pathname,"/api/auth/portal/exchange");
    assert.equal(init.headers.get("origin"),host);
    assert.equal(init.headers.get("cookie"),null);
    assert.equal(await new Response(init.body).text(),body);
    return Response.json({success:false},{status:403});
  });
  assert.equal(exchanged.status,403);
});
