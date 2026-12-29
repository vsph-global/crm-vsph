import test from "node:test";
import assert from "node:assert/strict";
import { crmBasePath, crmApiBase, publicAsset } from "../src/utils/deployment.js";
import { clearCrmStorage } from "../src/utils/session.js";

test("root builds keep the existing API setting and asset paths", () => {
  assert.equal(crmBasePath(), "/");
  assert.equal(crmApiBase("/", "https://crm.example.invalid"), "https://crm.example.invalid");
  assert.equal(crmApiBase("/", ""), "");
  assert.equal(publicAsset("vsph-logo-dark.png", "/"), "/vsph-logo-dark.png");
});

test("the CRM base produces a single canonical API/asset prefix", () => {
  for (const value of ["/crm", "/crm/"]) assert.equal(crmBasePath(value), "/crm/");
  assert.equal(crmApiBase("/crm/"), "/crm");
  assert.equal(crmApiBase("/crm/", "/crm/"), "/crm");
  assert.equal(publicAsset("vsph-logo-email.png", "/crm/"), "/crm/vsph-logo-email.png");
  for (const value of ["/CRM/", "/lms/", "https://other.invalid/crm/"]) {
    assert.throws(() => crmBasePath(value));
  }
  for (const value of ["/crm/api", "", "https://backend.invalid"]) {
    assert.throws(() => crmApiBase("/crm/", value));
  }
});

test("logout removes CRM identity and its user-specific preferences only", () => {
  const values = new Map([
    ["vsph_auth_token", "synthetic-token"],
    ["vsph_tenant_id", "tenant-a"],
    ["vsph_user_actions", "{}"],
    ["vsph_profile_about", "fixture profile"],
    ["campaign_email_last_sender", "fixture@example.invalid"],
    ["vsph.sidebar.collapsed", "true"],
    ["vsph_portal_session", "portal"],
    ["lms_session", "lms"],
  ]);
  clearCrmStorage({ removeItem: key => values.delete(key) });
  assert.deepEqual([...values], [["vsph_portal_session", "portal"], ["lms_session", "lms"]]);
});
