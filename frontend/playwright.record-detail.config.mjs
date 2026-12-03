import {defineConfig} from "@playwright/test";
import base from "./playwright.config.mjs";
export default defineConfig({...base,testMatch:"record-detail.browser.spec.mjs",webServer:{...base.webServer,url:"http://127.0.0.1:4174/dev/opportunities-preview"}});
