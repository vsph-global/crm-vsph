// Test-only gateway. It never contacts the real CRM or a provider.
import { createServer, request } from "node:http";
import { readFile, stat } from "node:fs/promises";
import { resolve, extname, sep } from "node:path";

const segment = (path, prefix) => path === prefix || path.startsWith(prefix + "/");
const uiPaths = ["/v2", "/superadmin", "/accept-invite", "/dashboard", "/contacts",
  "/accounts", "/opportunities", "/projects", "/campaigns", "/tasks"];
const mime = { ".html": "text/html", ".js": "text/javascript", ".css": "text/css", ".png": "image/png" };

async function serveBuild(req, res, dist, path) {
  if (!["GET", "HEAD"].includes(req.method)) {
    res.writeHead(405).end();
    return;
  }
  const file = resolve(dist, "." + path);
  if (file !== dist && !file.startsWith(dist + sep)) {
    res.writeHead(404).end();
    return;
  }
  let found = false;
  try { found = (await stat(file)).isFile(); } catch { /* a route may not be a file */ }
  if (!found && (path.startsWith("/assets/") || extname(path))) {
    res.writeHead(404).end();
    return;
  }
  const selected = found ? file : resolve(dist, "index.html");
  const bytes = await readFile(selected);
  res.writeHead(200, { "Content-Type": mime[extname(selected)] ?? "application/octet-stream" });
  res.end(req.method === "HEAD" ? undefined : bytes);
}

function proxy(req, res, port, path) {
  const upstream = request({
    host: "127.0.0.1", port, path, method: req.method,
    headers: { ...req.headers, host: "127.0.0.1:" + port },
  }, response => {
    res.writeHead(response.statusCode, response.headers);
    response.pipe(res);
  });
  upstream.on("error", () => res.writeHead(502).end());
  req.pipe(upstream);
}

export async function startCrmGateway(rootDist, crmDist) {
  const calls = [];
  const backend = createServer(async (req, res) => {
    const chunks = [];
    for await (const chunk of req) chunks.push(chunk);
    const body = Buffer.concat(chunks).toString();
    const { pathname } = new URL(req.url, "http://fixture.invalid");
    const call = { path: req.url, method: req.method, body, authorization: req.headers.authorization,
      timestamp: req.headers["x-vsph-timestamp"], signature: req.headers["x-vsph-signature"] };
    calls.push(call);
    let status = 200;
    let data;
    if (pathname === "/api/auth/login" && req.method === "POST") {
      const email = JSON.parse(body).email;
      const platform = email.startsWith("platform");
      data = { success: true, token: "fixture-token", user: {
        id: "fixture-user", name: "Fixture User", email,
        role: platform ? "SUPER_ADMIN" : "ADMIN",
        orgRole: platform ? "PLATFORM_SUPERADMIN" : "ORG_SUPER_ADMIN",
        isTenantOwner: !platform, tenantId: platform ? null : "tenant-fixture",
        tenantName: "Fixture organization", tenantCode: "FIXTURE", modules: null, moduleActions: null,
      }};
    } else if (pathname === "/api/invitations/accept" && req.method === "POST") {
      data = { success: true };
    } else if (pathname.startsWith("/api/invitations/")) {
      data = { success: true, data: { usable: true, status: "PENDING", email: "invite@example.invalid",
        organizationName: "Fixture organization", role: "ADMIN" } };
    } else if (pathname === "/api/fixture/echo") {
      data = call;
    } else {
      status = req.headers.authorization ? 403 : 401;
      data = { success: false, message: "Fixture request denied" };
    }
    res.writeHead(status, { "Content-Type": "application/json", "Cache-Control": "no-store" });
    res.end(JSON.stringify(data));
  });
  await new Promise(resolve => backend.listen(0, "127.0.0.1", resolve));
  const gateway = createServer(async (req, res) => {
    try {
      const raw = req.url.split("?")[0];
      const url = new URL(req.url, "http://fixture.invalid");
      const path = url.pathname;
      if (raw !== path || /%(?:2f|5c)/i.test(raw) || path.includes("//")) {
        return res.writeHead(404).end();
      }
      if (segment(path, "/crm/api")) return proxy(req, res, backend.address().port, req.url.slice(4));
      if (segment(path, "/api")) return proxy(req, res, backend.address().port, req.url);
      if (path === "/crm") {
        if (!["GET", "HEAD"].includes(req.method)) return res.writeHead(405).end();
        return res.writeHead(307, { Location: "/crm/" + url.search }).end();
      }
      if (segment(path, "/crm")) {
        if (path.startsWith("/crm/API")) return res.writeHead(404).end();
        return await serveBuild(req, res, crmDist, path.slice(4));
      }
      if (path === "/" || uiPaths.some(prefix => segment(path.toLowerCase(), prefix)) || path.startsWith("/assets/") ||
          ["/favicon.png", "/vsph-logo-dark.png", "/vsph-logo-white.png", "/vsph-logo-email.png"].includes(path)) {
        return await serveBuild(req, res, rootDist, path);
      }
      res.writeHead(404).end();
    } catch {
      res.writeHead(500).end();
    }
  });
  await new Promise(resolve => gateway.listen(0, "127.0.0.1", resolve));
  async function close(server) {
    await new Promise(resolve => {
      server.close(resolve);
      server.closeAllConnections();
    });
  }
  return {
    origin: "http://127.0.0.1:" + gateway.address().port,
    calls,
    close: async () => { await close(gateway); await close(backend); },
  };
}
