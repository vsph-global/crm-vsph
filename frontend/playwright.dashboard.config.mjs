import { defineConfig } from '@playwright/test';
const origin='http://127.0.0.1:4175';
export default defineConfig({
  testDir:'./tests',testMatch:['dashboard-preview.browser.spec.mjs','dashboard-live.browser.spec.mjs'],workers:1,retries:0,
  use:{baseURL:origin,browserName:'chromium',timezoneId:'Asia/Kolkata',trace:'retain-on-failure',screenshot:'only-on-failure'},
  webServer:{command:'npm run dev -- --host 127.0.0.1 --port 4175 --strictPort',url:origin+'/dev/dashboard-preview',reuseExistingServer:false,timeout:60000},
});
