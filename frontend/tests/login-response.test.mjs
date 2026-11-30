import test from "node:test";
import assert from "node:assert/strict";
import { isLoginResponse } from "../src/components/v2/login/loginResponse.js";

const cases = [
  [
    "valid admin",
    {
      "success": true,
      "token": "fixture-token",
      "user": {
        "id": "fixture-id",
        "name": "Fixture User",
        "email": "test@example.invalid",
        "role": "ADMIN",
        "orgRole": "ORG_ADMIN",
        "isTenantOwner": false,
        "tenantId": "fixture-tenant",
        "modules": [],
        "moduleActions": {}
      }
    },
    true
  ],
  [
    "valid platform",
    {
      "success": true,
      "token": "fixture-token",
      "user": {
        "id": "fixture-id",
        "name": "Fixture User",
        "email": "test@example.invalid",
        "role": "SUPER_ADMIN",
        "orgRole": "PLATFORM_SUPERADMIN",
        "isTenantOwner": false,
        "tenantId": null,
        "modules": null,
        "moduleActions": null
      }
    },
    true
  ],
  [
    "empty token",
    {
      "success": true,
      "token": "",
      "user": {
        "id": "fixture-id",
        "name": "Fixture User",
        "email": "test@example.invalid",
        "role": "ADMIN",
        "orgRole": "ORG_ADMIN",
        "isTenantOwner": false,
        "tenantId": "fixture-tenant",
        "modules": [],
        "moduleActions": {}
      }
    },
    false
  ],
  [
    "missing user",
    {
      "success": true,
      "token": "fixture"
    },
    false
  ],
  [
    "missing grants",
    {
      "success": true,
      "token": "fixture-token",
      "user": {
        "id": "fixture-id",
        "name": "Fixture User",
        "email": "test@example.invalid",
        "role": "ADMIN",
        "orgRole": "ORG_ADMIN",
        "isTenantOwner": false,
        "tenantId": "fixture-tenant",
        "moduleActions": {}
      }
    },
    false
  ],
  [
    "foreign role",
    {
      "success": true,
      "token": "fixture-token",
      "user": {
        "id": "fixture-id",
        "name": "Fixture User",
        "email": "test@example.invalid",
        "role": "UNKNOWN",
        "orgRole": "ORG_ADMIN",
        "isTenantOwner": false,
        "tenantId": "fixture-tenant",
        "modules": [],
        "moduleActions": {}
      }
    },
    false
  ],
  [
    "missing tenant",
    {
      "success": true,
      "token": "fixture-token",
      "user": {
        "id": "fixture-id",
        "name": "Fixture User",
        "email": "test@example.invalid",
        "role": "ADMIN",
        "orgRole": "ORG_ADMIN",
        "isTenantOwner": false,
        "tenantId": null,
        "modules": [],
        "moduleActions": {}
      }
    },
    false
  ],
  [
    "invalid actions",
    {
      "success": true,
      "token": "fixture-token",
      "user": {
        "id": "fixture-id",
        "name": "Fixture User",
        "email": "test@example.invalid",
        "role": "ADMIN",
        "orgRole": "ORG_ADMIN",
        "isTenantOwner": false,
        "tenantId": "fixture-tenant",
        "modules": [],
        "moduleActions": {
          "CONTACTS": "VIEW"
        }
      }
    },
    false
  ],
  [
    "null",
    null,
    false
  ],
  [
    "contradictory grants",
    {
      "success": true,
      "token": "fixture-token",
      "user": {
        "id": "fixture-id",
        "name": "Fixture User",
        "email": "test@example.invalid",
        "role": "ADMIN",
        "orgRole": "ORG_ADMIN",
        "isTenantOwner": false,
        "tenantId": "fixture-tenant",
        "modules": [],
        "moduleActions": null
      }
    },
    false
  ]
];
for (const [name, response, expected] of cases) {
  test(name, () => assert.equal(isLoginResponse(response), expected));
}
