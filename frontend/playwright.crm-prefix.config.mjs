import { defineConfig } from "@playwright/test";

export default defineConfig({
  testDir: "./tests",
  testMatch: "crm-path-prefix.browser.spec.mjs",
  workers: 1,
  retries: 0,
  timeout: 60_000,
  use: { browserName: "chromium", trace: "retain-on-failure" },
});
