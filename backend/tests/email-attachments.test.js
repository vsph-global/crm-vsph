import test from "node:test";
import assert from "node:assert/strict";
import { validateEmailAttachments, MAX_ATTACHMENT_BYTES } from "../src/lib/email-attachments.js";

test("accepts optional inline canonical attachments without changing content", () => {
  assert.deepEqual(validateEmailAttachments(undefined), []);
  const files = [{filename:"proposal.pdf",content:"YWJj"},{filename:"notes.txt",content:"YQ=="}];
  assert.deepEqual(validateEmailAttachments(files),files);
});
test("rejects malformed, path-backed, excessive and unsafe attachments", () => {
  const good={filename:"a.txt",content:"YQ=="};
  for (const value of [null, {}, Array(6).fill(good), [{...good,path:"https://example.test/a"}],
    [{...good,filename:"../a.txt"}], [{...good,filename:"a\r\n.txt"}], [{...good,content:"YR=="}],
    [{...good,content:"data:text/plain;base64,YQ=="}], [{...good,content:""}]]) {
    assert.throws(()=>validateEmailAttachments(value),error=>error.status===400);
  }
});
test("enforces the aggregate decoded byte limit", () => {
  const content=Buffer.alloc(MAX_ATTACHMENT_BYTES).toString("base64");
  assert.equal(validateEmailAttachments([{filename:"large.bin",content}]).length,1);
  assert.throws(()=>validateEmailAttachments([{filename:"large.bin",content},{filename:"small.txt",content:"YQ=="}]),error=>error.status===400);
});
