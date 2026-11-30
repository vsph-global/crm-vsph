import test from "node:test";
import assert from "node:assert/strict";
import {newCallDraft,callDraftErrors,callDraftPayload,callDraftDirty} from "../src/components/dashboard/dashboardCallDraft.js";
const contacts=[{contact_id:"a"},{contact_id:"b"}];
test("call requires exact linked record and nonblank subject and notes",()=>{
  const draft={...newCallDraft(),contactId:"missing",subject:" ",description:" "};
  assert.deepEqual(Object.keys(callDraftErrors(draft,contacts)),["contactId","subject","description"]);
  assert.deepEqual(callDraftErrors({...draft,contactId:"b",subject:"Subject",description:"Notes"},contacts),{});
});
test("call payload trims text and does not imply DNC mutation or follow-up",()=>{
  const draft={...newCallDraft(),contactId:"b",subject:" Subject ",description:" Notes ",outcome:"DNC"};
  assert.deepEqual(callDraftPayload(draft),{call_contact_fk:"b",call_subject:"Subject",call_description:"Notes",call_outcome:"DNC"});
  assert.equal(callDraftPayload({...draft,outcome:""}).call_outcome,null);
});
test("invalid outcomes, length limits and dirty state are explicit",()=>{
  assert.equal(callDraftDirty(newCallDraft()),false);
  const draft={...newCallDraft(),contactId:"a",subject:"x".repeat(192),description:"Notes",outcome:"UNKNOWN"};
  assert.equal(callDraftDirty(draft),true);
  assert.deepEqual(Object.keys(callDraftErrors(draft,contacts)),["subject","outcome"]);
});
