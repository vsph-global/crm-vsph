import test from "node:test";
import assert from "node:assert/strict";
import { sendInvitationEmail } from "../src/services/email.service.js";

process.env.RESEND_API_KEY = "re_test_key";

async function renderInvitation(options) {
  const originalFetch = global.fetch;
  let payload;
  global.fetch = async (url, init) => {
    assert.equal(String(url), "https://api.resend.com/emails");
    payload = JSON.parse(init.body);
    return new Response(JSON.stringify({ id: "test" }), {
      status: 200,
      headers: { "content-type": "application/json" },
    });
  };
  try {
    await sendInvitationEmail(options);
    return payload;
  } finally {
    global.fetch = originalFetch;
  }
}

test("employee invitation uses the full-width VSPH header and footer", async () => {
  const payload = await renderInvitation({
    to: "employee@example.test",
    name: "Sam",
    organizationName: "VSPH CRM",
    inviteUrl: "https://app.vsph.in/accept-invite?token=test-token",
  });

  assert.match(payload.html, /<table role="presentation" width="100%"/);
  assert.match(payload.html, /src="https:\/\/app\.vsph\.in\/crm\/vsph-logo-email\.png" alt="VSPH" width="200"/);
  assert.match(payload.html, /color:#9bc9ff;text-decoration:underline/);
  assert.match(payload.html, /bgcolor="#001B44"/);
  assert.match(payload.html, /All rights reserved/);
  assert.doesNotMatch(payload.html, /max-width:600px|border-radius:12px|box-shadow/i);
  assert.match(payload.html, /Set your password &amp; activate account/);
  assert.match(payload.text, /https:\/\/app\.vsph\.in\/accept-invite\?token=test-token/);
});

test("direct account invitation uses the same full-width wrapper", async () => {
  const payload = await renderInvitation({
    to: "employee@example.test",
    name: "Sam",
    organizationName: "VSPH CRM",
    inviteUrl: "https://app.vsph.in/accept-invite?token=test-token",
    isDirectAccount: true,
  });

  assert.match(payload.html, /<table role="presentation" width="100%"/);
  assert.match(payload.html, /src="https:\/\/app\.vsph\.in\/crm\/vsph-logo-email\.png" alt="VSPH" width="200"/);
  assert.match(payload.html, /color:#9bc9ff;text-decoration:underline/);
  assert.doesNotMatch(payload.html, /max-width:600px|border-radius:12px|box-shadow/i);
  assert.match(payload.html, /Sign in to CRM/);
});
