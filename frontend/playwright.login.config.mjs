import { defineConfig } from "@playwright/test";

const origin = "http://127.0.0.1:4175";
export default defineConfig({
  testDir: "./tests",
  testMatch: "login.browser.spec.mjs",
  workers: 1,
  retries: 0,
  use: { baseURL: origin, browserName: "chromium", trace: "retain-on-failure", screenshot: "only-on-failure" },
  webServer: {
    command: "npm run dev -- --host 127.0.0.1 --port 4175 --strictPort",
    url: origin + "/v2/login",
    reuseExistingServer: false,
    timeout: 60000,
    env: { VITE_API_URL: origin },
  },
});
