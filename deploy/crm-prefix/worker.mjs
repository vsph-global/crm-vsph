const PUBLIC_HOST = "app.vsph.in";
const CRM_ORIGIN = "https://crm-vsph.onrender.com";
const API_HEADERS = [
  "accept", "content-type", "content-encoding", "authorization", "origin",
  "access-control-request-method", "access-control-request-headers",
  "x-integration-key", "x-vsph-timestamp", "x-vsph-signature",
];
const PUBLIC_FILES = new Set(["/favicon.png", "/vsph-logo-dark.png", "/vsph-logo-white.png", "/vsph-logo-email.png"]);
const APP_ROUTES = ["/v2", "/superadmin", "/accept-invite", "/dashboard", "/contacts", "/accounts", "/opportunities", "/projects", "/campaigns", "/tasks"];
const under = (path, prefix) => path === prefix || path.startsWith(prefix + "/");
const isRead = method => method === "GET" || method === "HEAD";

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

  // The dashboard Route must end in '*' to handle query strings. Never claim
  // a sibling path such as /crm-news; let the existing Pages origin serve it.
  if (path.startsWith("/crm") && (/%(?:25)*(?:2f|5c|2e)/i.test(path) || path.includes("//"))) {
    return new Response(null, { status: 404 });
  }
  if (!under(path, "/crm")) return fetcher(request);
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
  return assetPath ? response : noStore(response);
}

export default { fetch: (request, env) => handleRequest(request, env) };
