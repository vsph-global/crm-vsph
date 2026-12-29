import test from "node:test";
import assert from "node:assert/strict";
import { spawnSync } from "node:child_process";
import { fileURLToPath } from "node:url";
import { buildInviteUrl } from "../src/lib/onboarding.logic.js";
import { buildWelcomeLoginUrl, browserOrigins } from "../src/lib/publicUrls.js";

test("invitation and welcome links keep the configured CRM path", () => {
  for (const base of ["https://app.vsph.in/crm", "https://app.vsph.in/crm/"]) {
    assert.equal(buildInviteUrl("a+b /?", base), "https://app.vsph.in/crm/accept-invite?token=a%2Bb%20%2F%3F");
    assert.equal(buildWelcomeLoginUrl(base), "https://app.vsph.in/crm/v2/login/client");
  }
  assert.equal(buildInviteUrl("token", "https://crm.example.invalid/"), "https://crm.example.invalid/accept-invite?token=token");
  assert.equal(buildWelcomeLoginUrl(undefined), "http://localhost:5173/v2/login/client");
  for (const base of ["javascript:alert(1)", "https://user:pass@example.invalid", "https://app.vsph.in/crm?next=x", "https://app.vsph.in/crm?", "https://app.vsph.in/crm#", "/crm"]) {
    assert.throws(() => buildInviteUrl("token", base));
    assert.throws(() => buildWelcomeLoginUrl(base));
  }
});

test("CORS accepts configured browser origins, not link bases or wildcards", () => {
  assert.deepEqual(browserOrigins("https://app.vsph.in, http://localhost:5173/, https://app.vsph.in/crm, *, invalid"), [
    "https://app.vsph.in", "http://localhost:5173",
  ]);
  assert.deepEqual(browserOrigins("https://app.vsph.in/crm"), []);
});


test("a malformed public link base prevents the server from accepting requests", () => {
  const result = spawnSync(process.execPath, [fileURLToPath(new URL("../src/server.js", import.meta.url))], {
    env: { ...process.env, NODE_ENV: "test", PORT: "0",
      AUTH_TOKEN_SECRET: "isolated-fixture-session-secret-not-production",
      INVITATION_BASE_URL: "/crm" },
    encoding: "utf8", timeout: 5000,
  });
  assert.equal(result.status, 1, result.stderr);
  assert.match(result.stderr, /CRM link base must be an absolute HTTP\(S\) URL/);
  assert.doesNotMatch(result.stdout, /Server running on port/);
});
