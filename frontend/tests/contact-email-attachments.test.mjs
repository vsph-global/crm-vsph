import test from "node:test";
import assert from "node:assert/strict";
import { addEmailAttachments, MAX_ATTACHMENT_BYTES, validAttachmentName } from "../src/components/contact/emailAttachmentUtils.js";
const file=(name,size=1)=>({name,size});
test("adds files without altering the current draft, preserving duplicate names",()=>{
  const first=[file("proposal.pdf")];
  const result=addEmailAttachments(first,[file("proposal.pdf"),file("quote.txt")]);
  assert.equal(first.length,1);
  assert.equal(result.files.length,3);
  assert.equal(result.error,"");
});
test("rejects empty or unsafe files, total size and count violations",()=>{
  const result=addEmailAttachments([], [file("empty.pdf",0),file("../bad.txt"),file("big.pdf",MAX_ATTACHMENT_BYTES),file("extra.txt")]);
  assert.deepEqual(result.files,[file("big.pdf",MAX_ATTACHMENT_BYTES)]);
  assert.ok(result.error);
  assert.equal(addEmailAttachments([],Array.from({length:6},(_,i)=>file(i+".txt"))).files.length,5);
});

test("filename validation rejects every ASCII control character and path separator",()=>{
  for (const code of [...Array.from({length:32},(_,i)=>i),127]) {
    assert.equal(validAttachmentName("a"+String.fromCharCode(code)+".pdf"),false);
  }
  for (const name of ["a/b.pdf","a\\b.pdf",".",".."," a.pdf","a.pdf "]) assert.equal(validAttachmentName(name),false);
  for (const name of ["proposal.pdf","Quarterly report.pdf","报价.pdf"]) assert.equal(validAttachmentName(name),true);
});
