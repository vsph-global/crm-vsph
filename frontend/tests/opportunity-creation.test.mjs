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
