import { test, expect } from "@playwright/test";

// Every API request is intercepted; no live database or credentials are used.
test.beforeEach(async ({ page }) => {
  await page.route("**/api/**", route => route.fulfill({ status: 503, json: { success: false } }));
});

test("shared route, legacy aliases, and dedicated superadmin entry", async ({ page }) => {
  for (const path of ["/", "/v2/login/client", "/v2/login/admin", "/v2/login/employee"]) {
    await page.goto(path);
    await expect(page).toHaveURL(/\/v2\/login$/);
    await expect(page.getByRole("heading", { name: "Welcome back" })).toBeVisible();
  }
  await page.goto("/v2/login/superadmin");
  await expect(page.getByRole("heading", { name: "Superadmin login" })).toBeVisible();
});

test("desktop composition, keyboard focus, validation and password visibility", async ({ page }) => {
  await page.setViewportSize({ width: 1440, height: 900 });
  await page.goto("/v2/login");
  await expect(page.locator(".crm-login-brand")).toBeVisible();
  await expect(page.getByText("Building What's Next.", { exact: true })).toBeVisible();
  await expect(page.getByText("Relationship intelligence", { exact: false })).toHaveCount(0);
  await page.keyboard.press("Tab");
  await expect(page.getByLabel("Work email")).toBeFocused();
  await page.getByRole("button", { name: "Sign in", exact: true }).click();
  expect(await page.getByLabel("Work email").evaluate(input => input.validity.valueMissing)).toBe(true);
  await expect(page.getByLabel("Work email")).toBeFocused();
  await expect(page.getByLabel("Work email")).toHaveAttribute("aria-invalid", "true");
  await page.getByLabel("Work email").fill("test@example.invalid");
  await page.getByLabel("Password", { exact: true }).fill("fixture-password");
  await page.getByRole("button", { name: "Show password" }).click();
  await expect(page.getByLabel("Password", { exact: true })).toHaveAttribute("type", "text");
  await page.getByRole("button", { name: "Hide password" }).click();
  await expect(page.getByLabel("Password", { exact: true })).toHaveAttribute("type", "password");
});

test("mobile and reduced motion keep the form usable", async ({ page }) => {
  await page.setViewportSize({ width: 320, height: 568 });
  await page.emulateMedia({ reducedMotion: "reduce" });
  await page.goto("/v2/login");
  await expect(page.locator(".crm-login-brand")).toBeHidden();
  await expect(page.getByRole("img", { name: "VSPH" })).toBeVisible();
  await expect(page.getByRole("button", { name: "Sign in", exact: true })).toBeVisible();
  expect(await page.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth)).toBe(true);
  await expect(page.getByRole("button", { name: "Sign in", exact: true })).toHaveCSS("transition-duration", "0s");
});

test("loading prevents duplicate submission and rejected credentials are recoverable", async ({ page }) => {
  let requests = 0;
  let release;
  const gate = new Promise(resolve => { release = resolve; });
  await page.route("**/api/auth/login", async route => {
    requests++;
    expect(route.request().postDataJSON()).toEqual({ email: "test@example.invalid", password: "fixture-password" });
    await gate;
    await route.fulfill({ status: 401, json: { success: false, message: "Invalid password" } });
  });
  await page.goto("/v2/login");
  await page.getByLabel("Work email").fill("test@example.invalid");
  await page.getByLabel("Password", { exact: true }).fill("fixture-password");
  try {
    await page.getByRole("button", { name: "Sign in", exact: true }).click();
    await expect(page.getByRole("button", { name: "Signing in…" })).toBeDisabled();
    await expect.poll(() => requests).toBe(1);
    await page.getByLabel("Password", { exact: true }).press("Enter");
    expect(requests).toBe(1);
  } finally {
    release();
  }
  await expect(page.locator(".crm-login-feedback").getByRole("alert")).toContainText("Check your email and password");
  await expect(page.getByRole("button", { name: "Sign in", exact: true })).toBeEnabled();
  expect(await page.evaluate(() => localStorage.getItem("vsph_auth_token"))).toBeNull();
  expect(requests).toBe(1);
});

for (const [role, target] of [["ADMIN", "/v2/dashboard"], ["SUPER_ADMIN", "/superadmin"]]) {
  test(`successful ${role} login retains session and routes by response role`, async ({ page }) => {
    const user = {
      id: "fixture-user-id", name: "Fixture User", email: "test@example.invalid", role,
      orgRole: role === "ADMIN" ? "ORG_SUPER_ADMIN" : "PLATFORM_SUPERADMIN",
      isTenantOwner: role === "ADMIN", tenantId: role === "ADMIN" ? "fixture-tenant-id" : null,
      tenantName: role === "ADMIN" ? "Fixture organization" : null,
      tenantCode: role === "ADMIN" ? "FIXTURE" : null,
      modules: null, moduleActions: null,
    };
    await page.route("**/api/auth/login", route => route.fulfill({
      status: 200, json: { success: true, token: "synthetic-test-token", user },
    }));
    await page.goto("/v2/login");
    await page.getByLabel("Work email").fill(user.email);
    await page.getByLabel("Password", { exact: true }).fill("fixture-password");
    await page.getByRole("button", { name: "Sign in", exact: true }).click();
    await expect(page).toHaveURL(url => url.pathname === target);
    const session = await page.evaluate(() => ({
      token: localStorage.getItem("vsph_auth_token"),
      role: localStorage.getItem("vsph_user_role"),
      modules: localStorage.getItem("vsph_user_modules"),
      actions: localStorage.getItem("vsph_user_actions"),
    }));
    expect(session).toEqual({ token: "synthetic-test-token", role, modules: "null", actions: "null" });
  });
}

test("microinteractions reverse without changing password or control geometry", async ({ page }) => {
  await page.setViewportSize({ width: 1440, height: 900 });
  await page.goto("/v2/login");
  const email = page.getByLabel("Work email");
  const password = page.getByLabel("Password", { exact: true });
  await email.focus();
  await expect(page.locator('label[for="email"]')).toHaveCSS("color", "rgb(0, 105, 200)");
  await password.fill("fixture-password");
  const toggle = page.locator(".crm-login-password-toggle");
  const before = await toggle.boundingBox();
  await page.getByRole("button", { name: "Show password" }).click();
  await expect(password).toHaveAttribute("type", "text");
  await page.getByRole("button", { name: "Hide password" }).click();
  await expect(password).toHaveAttribute("type", "password");
  await expect(password).toHaveValue("fixture-password");
  await expect(toggle.locator('[data-visible="true"]')).toHaveCSS("opacity", "1");
  await expect(toggle.locator('[data-visible="false"]')).toHaveCSS("opacity", "0");
  expect(await toggle.boundingBox()).toEqual(before);
});

test("Caps Lock feedback is contextual and reduced motion removes animation", async ({ page }) => {
  await page.emulateMedia({ reducedMotion: "reduce" });
  await page.goto("/v2/login");
  const password = page.getByLabel("Password", { exact: true });
  await password.focus();
  await password.evaluate(input => {
    input.dispatchEvent(new KeyboardEvent("keydown", { key: "A", bubbles: true, modifierCapsLock: true }));
  });
  await expect(page.getByText("Caps Lock is on", { exact: true })).toBeVisible();
  await expect(password).toHaveAttribute("aria-describedby", "login-caps-lock");
  await page.getByLabel("Work email").focus();
  await expect(page.getByText("Caps Lock is on", { exact: true })).toHaveCount(0);
  await expect(page.locator(".crm-login-toggle-icon").first()).toHaveCSS("transition-duration", "0s");
  await expect(page.locator(".crm-login-arrow-layer")).toHaveCSS("transition-duration", "0s");
});

test("inline validation, autofill-compatible form values and stable server feedback", async ({ page }) => {
  await page.setViewportSize({ width: 1366, height: 768 });
  let requests = 0;
  await page.route("**/api/auth/login", async route => {
    requests++;
    expect(route.request().postDataJSON()).toEqual({ email: "test@example.invalid", password: "  fixture password  " });
    await route.fulfill({ status: 503, json: { success: false } });
  });
  await page.goto("/v2/login");
  const email = page.getByLabel("Work email");
  const password = page.getByLabel("Password", { exact: true });
  const submit = page.getByRole("button", { name: "Sign in", exact: true });
  await email.fill("not-an-email");
  await submit.click();
  await expect(email).toBeFocused();
  await expect(page.getByText("Enter a valid email address.")).toBeVisible();
  await expect(page.getByText("Enter your password.", { exact: true })).toBeVisible();
  expect(requests).toBe(0);
  // Direct DOM value assignment simulates autofill without input events.
  await email.evaluate(input => { input.value = "test@example.invalid"; });
  await password.evaluate(input => { input.value = "  fixture password  "; });
  await submit.click();
  await expect(page.locator(".crm-login-feedback").getByRole("alert")).toContainText("temporarily unavailable");
  await expect(email).toHaveAttribute("aria-invalid", "false");
  await expect(password).toHaveValue("  fixture password  ");
  const before = await email.boundingBox();
  await submit.click();
  await expect(page.locator(".crm-login-feedback").getByRole("alert")).toContainText("temporarily unavailable");
  expect(await email.boundingBox()).toEqual(before);
  expect(requests).toBe(2);
});

test("connection failure can be retried without losing credentials", async ({ page }) => {
  let attempts = 0;
  await page.route("**/api/auth/login", async route => {
    if (++attempts === 1) await route.abort("failed");
    else await route.fulfill({ status: 429, json: { success: false } });
  });
  await page.goto("/v2/login");
  const email = page.getByLabel("Work email");
  const password = page.getByLabel("Password", { exact: true });
  await email.fill("test@example.invalid");
  await password.fill("fixture-password");
  await page.getByRole("button", { name: "Sign in", exact: true }).click();
  await expect(page.locator(".crm-login-feedback").getByRole("alert")).toContainText("Check your connection");
  await expect(password).toHaveValue("fixture-password");
  await page.getByRole("button", { name: "Sign in", exact: true }).click();
  await expect(page.locator(".crm-login-feedback").getByRole("alert")).toContainText("Too many attempts");
  expect(attempts).toBe(2);
});

test("a stalled sign-in times out and unlocks the form", async ({ page }) => {
  await page.clock.install();
  let started = false;
  let release;
  const gate = new Promise(resolve => { release = resolve; });
  await page.route("**/api/auth/login", async route => {
    started = true;
    await gate;
    await route.fulfill({ status: 503, json: { success: false } }).catch(() => {});
  });
  await page.goto("/v2/login");
  await page.getByLabel("Work email").fill("test@example.invalid");
  await page.getByLabel("Password", { exact: true }).fill("fixture-password");
  try {
    await page.getByRole("button", { name: "Sign in", exact: true }).click();
    await expect.poll(() => started).toBe(true);
    await page.clock.fastForward(20001);
    await expect(page.locator(".crm-login-feedback").getByRole("alert")).toContainText("timed out");
    await expect(page.getByRole("button", { name: "Sign in", exact: true })).toBeEnabled();
    await expect(page.getByLabel("Password", { exact: true })).toHaveValue("fixture-password");
    expect(await page.evaluate(() => localStorage.getItem("vsph_auth_token"))).toBeNull();
  } finally {
    release();
  }
});

test("tablet and short mobile viewport keep the login action reachable", async ({ page }) => {
  for (const [width, height] of [[768, 1024], [390, 320], [320, 568]]) {
    await page.setViewportSize({ width, height });
    await page.goto("/v2/login");
    await expect(page.locator(".crm-login-brand")).toBeHidden();
    expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth)).toBe(true);
    const submit = page.getByRole("button", { name: "Sign in", exact: true });
    await submit.scrollIntoViewIfNeeded();
    await expect(submit).toBeInViewport();
  }
});

test("reference layout groups the logo and form on the right of the light artwork panel", async ({ page }) => {
  await page.setViewportSize({ width: 1440, height: 900 });
  await page.emulateMedia({ reducedMotion: "reduce" });
  await page.goto("/v2/login");
  const brand = page.locator(".crm-login-brand");
  const main = page.locator(".crm-login-main");
  const logo = page.getByRole("img", { name: "VSPH" });
  const email = page.getByLabel("Work email");
  await expect(brand).toBeVisible();
  await expect(brand.locator(".crm-login-art path")).toHaveCount(40);
  await expect(brand.locator(".crm-login-art-highlight")).toHaveCSS("animation-name", "none");
  const [brandBox, mainBox, logoBox, emailBox] = await Promise.all([brand, main, logo, email].map(node => node.boundingBox()));
  expect(brandBox.x).toBeLessThan(mainBox.x);
  expect(Math.abs(brandBox.width - mainBox.width)).toBeLessThanOrEqual(1);
  expect(Math.abs(logoBox.x - emailBox.x)).toBeLessThanOrEqual(1);
  expect(logoBox.y + logoBox.height).toBeLessThan(emailBox.y);
  expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth)).toBe(true);
});

test("invalid successful response does not create a session", async ({ page }) => {
  await page.route("**/api/auth/login", route => route.fulfill({
    status: 200, json: { success: true, token: "fixture-token" },
  }));
  await page.goto("/v2/login");
  await page.getByLabel("Work email").fill("test@example.invalid");
  await page.getByLabel("Password", { exact: true }).fill("fixture-password");
  await page.getByRole("button", { name: "Sign in", exact: true }).click();
  await expect(page.locator(".crm-login-feedback").getByRole("alert")).toContainText("invalid sign-in response");
  await expect(page).toHaveURL(/\/v2\/login$/);
  expect(await page.evaluate(() => localStorage.getItem("vsph_auth_token"))).toBeNull();
});

test("malformed error JSON preserves HTTP status and stale bearer is not sent to login", async ({ page }) => {
  await page.addInitScript(() => localStorage.setItem("vsph_auth_token", "stale-fixture-token"));
  await page.route("**/api/auth/login", route => {
    expect(route.request().headers().authorization).toBeUndefined();
    return route.fulfill({ status: 503, contentType: "application/json", body: "invalid JSON" });
  });
  await page.goto("/v2/login");
  await page.getByLabel("Work email").fill("test@example.invalid");
  await page.getByLabel("Password", { exact: true }).fill("fixture-password");
  await page.getByRole("button", { name: "Sign in", exact: true }).click();
  await expect(page.locator(".crm-login-feedback").getByRole("alert")).toContainText("temporarily unavailable");
});
