import test from "node:test";
import assert from "node:assert/strict";
import {opportunityDraft,opportunityErrors,opportunityPayload,relationOptions} from "../src/components/opportunity/opportunityCreationUtils.js";
test("context and original owner survive initialization without inventing stage or value",()=>{
 const draft=opportunityDraft(null,"company","actor");
 assert.equal(draft.opportunity_account_fk,"company");assert.equal(draft.opportunity_owner_fk,"actor");assert.equal(draft.opportunity_stage,"");
 const edit=opportunityDraft({opportunity_owner_fk:"original",opportunity_close_date:"2027-01-01T00:00:00Z",opportunity_value:0},"other","actor");
 assert.equal(edit.opportunity_owner_fk,"original");assert.equal(edit.opportunity_value,0);assert.equal(edit.opportunity_close_date,"2027-01-01");
 assert.equal(edit.opportunity_stage,"");
});
test("validation mirrors required identity and decimal/currency pairing",()=>{
 const draft=opportunityDraft(null,"","actor");
 assert.deepEqual(Object.keys(opportunityErrors(draft)),["opportunity_name","opportunity_close_date"]);
 Object.assign(draft,{opportunity_name:"Deal",opportunity_close_date:"2027-01-01",opportunity_value:"-1",opportunity_currency:"I"});
 assert.deepEqual(Object.keys(opportunityErrors(draft)),["opportunity_value","opportunity_currency"]);
 Object.assign(draft,{opportunity_value:"0.00",opportunity_currency:"inr"});
 assert.deepEqual(opportunityErrors(draft),{});assert.equal(opportunityPayload(draft).opportunity_currency,"INR");
 draft.opportunity_value="";assert.equal(opportunityPayload(draft).opportunity_currency,"");
});
test("relation search keeps exact IDs and missing contextual records",()=>{
 const records=[{id:"a",name:"Same"},{id:"b",name:"Same"}];
 assert.deepEqual(relationOptions(records,"","same").map(x=>x.id),["a","b"]);
 assert.deepEqual(relationOptions(records,"b","other").map(x=>x.id),["b"]);
 assert.deepEqual(relationOptions(records,"context","other").map(x=>x.id),["context"]);
});

test("opportunity edits preserve untouched precise dates, relationship IDs and commercial values",()=>{
  const initial=opportunityDraft({opportunity_name:"Original",opportunity_owner_fk:"owner",opportunity_close_date:"2027-01-01T12:34:56.789Z",opportunity_pitched_at:"2026-12-15T19:21:00Z",opportunity_value:"5.25",opportunity_currency:"INR",opportunity_account_fk:"hidden-account"});
  assert.deepEqual(opportunityPayload({...initial,opportunity_name:"Renamed"},initial),{opportunity_name:"Renamed"});
  assert.deepEqual(opportunityPayload(initial,initial),{});
  assert.deepEqual(opportunityPayload({...initial,opportunity_account_fk:""},initial),{opportunity_account_fk:""});
  assert.deepEqual(opportunityPayload({...initial,opportunity_value:""},initial),{opportunity_value:"",opportunity_currency:""});
  assert.deepEqual(opportunityPayload({...initial,opportunity_value:"0"},initial),{opportunity_value:"0",opportunity_currency:"INR"});
});
