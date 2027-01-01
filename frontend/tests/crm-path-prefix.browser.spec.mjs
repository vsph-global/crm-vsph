import { test, expect } from "@playwright/test";
import { mkdtemp, rm, readFile } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join, resolve } from "node:path";
import { execFileSync } from "node:child_process";
import { startCrmGateway } from "./crm-path-prefix.gateway.mjs";

let temp, gateway;
test.beforeAll(async () => {
  temp = await mkdtemp(join(tmpdir(), "crm-prefix-"));
  for (const [name, base, api] of [["root", "/", ""], ["crm", "/crm/", "/crm"]]) {
    execFileSync(process.execPath, [resolve("node_modules/vite/bin/vite.js"), "build", "--outDir", join(temp, name)], {
      env: { ...process.env, VITE_BASE_PATH: base, VITE_API_URL: api },
      stdio: "pipe",
    });
  }
  gateway = await startCrmGateway(join(temp, "root"), join(temp, "crm"));
});
test.afterAll(async () => {
  await gateway?.close();
  if (temp) await rm(temp, { recursive: true, force: true });
});
test.beforeEach(async ({ page }) => {
  // Provider fonts and any external origin are not part of this fixture.
  await page.route("**/*", route => route.request().url().startsWith(gateway.origin + "/") ? route.continue() : route.abort());
});

test("built assets and exact API proxy/legacy/reserved route boundaries", async ({ request }) => {
  for (const [name, base] of [["root", "/"], ["crm", "/crm/"]]) {
    const html = await readFile(join(temp, name, "index.html"), "utf8");
    expect(html).toContain(`src="${base}assets/`);
    expect(html).toContain(`href="${base}favicon.png"`);
    for (const match of html.matchAll(/(?:src|href)="([^"]+\.(?:js|css|png))"/g)) {
      const response = await request.get(gateway.origin + match[1]);
      expect(response.ok()).toBe(true);
      expect(response.headers()["content-type"]).not.toContain("text/html");
    }
  }
  for (const prefix of ["", "/crm"]) {
    const result = await request.patch(gateway.origin + prefix + "/api/fixture/echo?q=a%2Bb", {
      headers: { Authorization: "Bearer synthetic" }, data: "unchanged body",
    });
    expect(await result.json()).toMatchObject({ path: "/api/fixture/echo?q=a%2Bb", method: "PATCH", body: "unchanged body", authorization: "Bearer synthetic" });
    // The real integration HMAC covers the raw body and these headers.
    const signedBody = '{ "synthetic": true }\n';
    const signed = await request.post(gateway.origin + prefix + "/api/fixture/echo", {
      headers: { "Content-Type": "application/json", "X-VSPH-Timestamp": "12345", "X-VSPH-Signature": "fixture-signature" },
      data: signedBody,
    });
    expect(await signed.json()).toMatchObject({ method: "POST", body: signedBody, timestamp: "12345", signature: "fixture-signature" });
    const options = await request.fetch(gateway.origin + prefix + "/api/fixture/echo", { method: "OPTIONS", maxRedirects: 0 });
    expect((await options.json()).method).toBe("OPTIONS");
    const denied = await request.get(gateway.origin + prefix + "/api/accounts/other-tenant", { headers: { Authorization: "Bearer fixture-token" } });
    expect(denied.status()).toBe(403);
    expect(denied.headers()["content-type"]).toContain("application/json");
    expect((await request.get(gateway.origin + prefix + "/api/accounts")).status()).toBe(401);
  }
  const redirect = await request.get(gateway.origin + "/crm?source=old%2Bnew", { maxRedirects: 0 });
  expect(redirect.status()).toBe(307);
  expect(redirect.headers().location).toBe("/crm/?source=old%2Bnew");
  for (const path of ["/crm/assets/missing.js", "/crm/API/accounts", "/CRM/v2/login", "/crmfoo/api", "/lms/v2/login"]) {
    expect((await request.get(gateway.origin + path)).status()).toBe(404);
  }
  const legacyLogo = await request.get(gateway.origin + "/vsph-logo-email.png");
  const crmLogo = await request.get(gateway.origin + "/crm/vsph-logo-email.png");
  expect(legacyLogo.headers()["content-type"]).toBe("image/png");
  expect(crmLogo.status()).toBe(200);
  expect(crmLogo.headers()["content-type"]).toBe("image/png");
  expect(await crmLogo.body()).toEqual(await legacyLogo.body());
});

for (const mount of ["", "/crm"]) {
  test(`login, reload and logout stay within ${mount || "/"}`, async ({ page }) => {
    if (!mount) {
      // Existing root-path React Router aliases were case-insensitive.
      await page.goto(gateway.origin + "/V2/login");
      await expect(page.getByRole("heading", { name: "Welcome back" })).toBeVisible();
    }
    await page.goto(gateway.origin + mount + "/v2/login/client");
    await expect(page.getByRole("heading", { name: "Welcome back" })).toBeVisible();
    await expect(page).toHaveURL(gateway.origin + mount + "/v2/login");
    const logo = page.getByRole("img", { name: "VSPH" }).first();
    await expect.poll(() => logo.evaluate(img => img.complete && img.naturalWidth > 0)).toBe(true);
    await page.evaluate(() => { localStorage.setItem("vsph_portal_session", "portal"); localStorage.setItem("lms_session", "lms"); });
    await page.getByLabel("Work email").fill("owner@example.invalid");
    await page.getByLabel("Password", { exact: true }).fill("fixture-password");
    const login = page.waitForResponse(response => response.url().endsWith(mount + "/api/auth/login"));
    await page.getByRole("button", { name: "Sign in", exact: true }).click();
    expect((await login).status()).toBe(200);
    await expect(page).toHaveURL(gateway.origin + mount + "/v2/dashboard");
    await page.reload();
    await expect(page.getByRole("link", { name: "VSPH CRM dashboard" })).toBeVisible();
    await page.goto(gateway.origin + mount + "/v2/contacts?contact_id=fixture%2Bcode");
    await expect(page).toHaveURL(gateway.origin + mount + "/v2/contacts?contact_id=fixture%2Bcode");
    await expect(page.getByRole("link", { name: "VSPH CRM dashboard" })).toBeVisible();
    page.once("dialog", dialog => dialog.accept());
    await page.getByTitle("Sign out").click();
    await expect(page).toHaveURL(gateway.origin + mount + "/v2/login");
    expect(await page.evaluate(() => [
      localStorage.getItem("vsph_auth_token"), localStorage.getItem("vsph_portal_session"),
      localStorage.getItem("lms_session"),
    ])).toEqual([null, "portal", "lms"]);
  });

  test(`invite token, welcome path and platform login remain inside ${mount || "/"}`, async ({ page }) => {
    const token = "a+b";
    const preview = page.waitForResponse(response => response.url().includes(mount + "/api/invitations/a%2Bb"));
    await page.goto(gateway.origin + mount + "/accept-invite?token=a%2Bb");
    expect((await preview).status()).toBe(200);
    await expect(page.getByLabel("New password")).toBeVisible();
    await page.getByLabel("New password").fill("fixture-password");
    await page.getByLabel("Confirm password").fill("fixture-password");
    const accept = page.waitForResponse(response => response.url().endsWith(mount + "/api/invitations/accept"));
    await page.locator("form button[type=submit]").click();
    expect((await accept).status()).toBe(200);
    expect(JSON.parse(gateway.calls.findLast(call => call.path === "/api/invitations/accept").body).token).toBe(token);
    await expect(page).toHaveURL(gateway.origin + mount + "/v2/login");
    await page.goto(gateway.origin + mount + "/v2/login/superadmin");
    await page.getByLabel("Work email").fill("platform@example.invalid");
    await page.getByLabel("Password", { exact: true }).fill("fixture-password");
    await page.getByRole("button", { name: "Sign in", exact: true }).click();
    await expect(page).toHaveURL(gateway.origin + mount + "/superadmin");
    await expect(page.getByTitle("Sign out")).toBeVisible();
    await page.getByTitle("Sign out").click();
    await expect(page).toHaveURL(gateway.origin + mount + "/v2/login");
  });
}
