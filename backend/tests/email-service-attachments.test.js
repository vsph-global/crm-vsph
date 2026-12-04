import test from "node:test";
import assert from "node:assert/strict";
import { sendMailBatchOrPerRecipient } from "../src/services/email.service.js";

process.env.RESEND_API_KEY = "re_test_key";

const message = (to, attachments) => ({
  from: "sender@example.test",
  to,
  subject: "Subject",
  text: "Body",
  ...(attachments ? { attachments } : {}),
});

test("messages with attachments skip the batch endpoint and send one by one", async () => {
  const calls = [];
  const originalFetch = global.fetch;
  global.fetch = async (url) => {
    calls.push(String(url));
    return new Response(JSON.stringify({ id: "test" }), {
      status: 200,
      headers: { "content-type": "application/json" },
    });
  };
  try {
    const attachment = { filename: "note.txt", content: "aGk=", content_type: "text/plain" };
    const result = await sendMailBatchOrPerRecipient([
      message("one@example.test", [attachment]),
      message("two@example.test", [attachment]),
    ]);
    assert.equal(calls.filter((url) => url.endsWith("/emails/batch")).length, 0);
    assert.equal(calls.filter((url) => url.endsWith("/emails")).length, 2);
    assert.deepEqual(result.results, [
      { to: "one@example.test", ok: true },
      { to: "two@example.test", ok: true },
    ]);
  } finally {
    global.fetch = originalFetch;
  }
});

test("messages without attachments still use the batch endpoint", async () => {
  const calls = [];
  const originalFetch = global.fetch;
  global.fetch = async (url) => {
    calls.push(String(url));
    return new Response(JSON.stringify({ data: [{ id: "test" }] }), {
      status: 200,
      headers: { "content-type": "application/json" },
    });
  };
  try {
    const result = await sendMailBatchOrPerRecipient([message("one@example.test")]);
    assert.deepEqual(calls, ["https://api.resend.com/emails/batch"]);
    assert.deepEqual(result.results, [{ to: "one@example.test", ok: true }]);
  } finally {
    global.fetch = originalFetch;
  }
});
