const PUBLIC_HOST = "app.vsph.in";
const CRM_ORIGIN = "https://crm-vsph.onrender.com";
const API_HEADERS = [
  "accept", "content-type", "content-encoding", "authorization", "origin",
  "access-control-request-method", "access-control-request-headers",
  "x-integration-key", "x-vsph-timestamp", "x-vsph-signature",
];
const PUBLIC_FILES = new Set(["/favicon.png", "/vsph-logo-dark.png", "/vsph-logo-white.png", "/vsph-logo-email.png"]);
const LEGACY_ALIASES = ["/accept-invite", "/dashboard", "/contacts", "/accounts", "/opportunities", "/projects", "/campaigns", "/tasks"];
const APP_ROUTES = ["/v2", "/superadmin", ...LEGACY_ALIASES];
const LEGACY_SECTIONS = ["/v2", "/V2", "/superadmin"];
const under = (path, prefix) => path === prefix || path.startsWith(prefix + "/");
const isRead = method => method === "GET" || method === "HEAD";
const COMING_SOON = `<!doctype html>
<html lang="en">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width,initial-scale=1">
<meta name="robots" content="noindex">
<title>VSPH | Application portal coming soon</title>
<style>
:root{font-family:Inter,system-ui,-apple-system,BlinkMacSystemFont,"Segoe UI",sans-serif;color:#00255a;background:#f7faff}
*{box-sizing:border-box}
body{min-height:100vh;min-height:100svh;margin:0;display:grid;grid-template-rows:auto 1fr auto;padding:clamp(24px,6vw,72px)}
header,main,footer{width:100%;max-width:1040px;margin-inline:auto}
header{font-size:20px;font-weight:750;letter-spacing:.06em;border-bottom:1px solid #dce6f2;padding-bottom:24px}
main{align-self:center;padding-block:clamp(42px,9vw,110px)}
.eyebrow{font-size:12px;font-weight:700;letter-spacing:.15em;color:#0069c8;text-transform:uppercase}
h1{font-size:clamp(42px,8vw,88px);letter-spacing:-.05em;line-height:1.05;margin:16px 0 20px}
.description{max-width:520px;font-size:clamp(16px,2.5vw,20px);line-height:1.65;color:#405570;margin:0 0 32px}
a{display:inline-block;color:white;background:#0069c8;text-decoration:none;font-weight:650;padding:14px 22px;border-radius:8px}
a:hover{background:#00255a}
a:focus-visible{outline:3px solid #00255a;outline-offset:4px}
footer{font-size:13px;color:#405570;border-top:1px solid #dce6f2;padding-top:20px}
</style>
</head>
<body>
<header aria-label="VSPH">VSPH</header>
<main>
<p class="eyebrow">Application portal</p>
<h1>Coming soon</h1>
<p class="description">We're preparing the unified application portal. In the meantime, you can continue using the existing CRM.</p>
<a href="/crm/v2/login">Open existing CRM</a>
</main>
<footer>VSPH &middot; Application portal</footer>
</body>
</html>`;
const ambiguous = path => /%(?:25)*(?:2f|5c|2e)/i.test(path) || path.includes("//");
const legacyUi = path =>
  LEGACY_SECTIONS.some(prefix => under(path, prefix)) ||
  LEGACY_ALIASES.some(alias => path === alias || path === alias + "/");

function noStore(response, sanitize = false) {
  const headers = new Headers(response.headers);
  headers.set("Cache-Control", "private, no-store");
  headers.set("CDN-Cache-Control", "no-store");
  headers.set("Cloudflare-CDN-Cache-Control", "no-store");
  if (sanitize) {
    headers.delete("Set-Cookie");
    headers.delete("Set-Cookie2");
    headers.delete("Clear-Site-Data");
  }
  return new Response(response.body, { status: response.status, statusText: response.statusText, headers });
}

function unavailable() {
  return noStore(Response.json({ success: false, message: "CRM API unavailable" }, { status: 502 }));
}

async function proxyApi(request, internal, search, fetcher) {
  const target = new URL(CRM_ORIGIN);
  target.pathname = internal;
  target.search = search;
  const headers = new Headers();
  for (const name of API_HEADERS) {
    const value = request.headers.get(name);
    if (value !== null) headers.set(name, value);
  }
  try {
    const response = await fetcher(target, {
      method: request.method,
      headers,
      body: isRead(request.method) ? undefined : request.body,
      redirect: "manual",
      cache: "no-store",
    });
    // Existing API routes do not redirect. Never relay or follow a credential redirect.
    if ([301, 302, 303, 307, 308].includes(response.status)) return unavailable();
    return noStore(response, true);
  } catch {
    return unavailable();
  }
}

export async function handleRequest(request, env, fetcher = fetch) {
  const url = new URL(request.url);
  if (url.hostname !== PUBLIC_HOST || url.protocol !== "https:") return new Response(null, { status: 404 });
  const path = url.pathname;
  if (path === "/" && isRead(request.method)) {
    return noStore(new Response(request.method === "HEAD" ? null : COMING_SOON, {
      headers: {
        "Content-Type": "text/html; charset=utf-8",
        "Content-Security-Policy": "default-src 'none'; style-src 'unsafe-inline'; base-uri 'none'; form-action 'none'; frame-ancestors 'none'",
        "X-Content-Type-Options": "nosniff",
        "Referrer-Policy": "no-referrer",
      },
    }));
  }

  // The dashboard Route must end in '*' to handle query strings. Never claim
  // a sibling path such as /crm-news; let the existing Pages origin serve it.
  if (path.startsWith("/crm") && ambiguous(path)) {
    return new Response(null, { status: 404 });
  }
  if (!under(path, "/crm")) {
    // Legacy route patterns also match siblings. Redirect only known UI reads;
    // preserve the original path and query, and never redirect API methods.
    if (isRead(request.method) && legacyUi(path)) {
      if (ambiguous(path)) return new Response(null, { status: 404 });
      if (under(path.toLowerCase(), "/v2/login")) {
        return noStore(Response.redirect(new URL("/", url), 307));
      }
      url.pathname = "/crm" + path;
      return noStore(Response.redirect(url, 307));
    }
    return fetcher(request);
  }
  if (path === "/crm") {
    if (!isRead(request.method)) return new Response(null, { status: 405, headers: { Allow: "GET, HEAD" } });
    url.pathname = "/crm/";
    return noStore(Response.redirect(url, 307));
  }

  const internal = path.slice("/crm".length);
  if (under(internal, "/api")) return proxyApi(request, internal, url.search, fetcher);
  if (under(internal.toLowerCase(), "/api")) return new Response(null, { status: 404 });
  if (!isRead(request.method)) return new Response(null, { status: 405, headers: { Allow: "GET, HEAD" } });

  // Assets are stored at the artifact root. APIs and missing files never fall
  // through to the SPA document. The public browser URL keeps /crm.
  const uiPath = internal === "/" || APP_ROUTES.some(prefix => under(internal.toLowerCase(), prefix));
  const assetPath = internal.startsWith("/assets/") || PUBLIC_FILES.has(internal) || (!uiPath && /\.[^/]+$/.test(internal));
  const response = await env.ASSETS.fetch(new Request(new URL(assetPath ? internal : "/index.html", "https://assets.local"), {
    method: request.method,
  }));
  if (assetPath) return response;
  // The portal authorization code uses the canonical SPA callback; never
  // cache it or send its URL as a referrer while the client removes the code.
  if (internal === "/v2/portal-sso/callback") {
    const protectedResponse=noStore(response);
    protectedResponse.headers.set("Referrer-Policy","no-referrer");
    return protectedResponse;
  }
  return noStore(response);
}

export default { fetch: (request, env) => handleRequest(request, env) };
