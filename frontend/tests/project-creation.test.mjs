import test from "node:test";
import assert from "node:assert/strict";
import {projectDraft,projectErrors,projectPayload} from "../src/components/project/projectCreationUtils.js";
test("new project defaults to active and requires only location",()=>{
  const draft=projectDraft();
  assert.equal(draft.project_is_active,"ACTIVE");
  assert.deepEqual(projectErrors(draft),{project_location:"Enter a location."});
  assert.deepEqual(projectErrors({...draft,project_location:"Delhi"}),{});
});
test("edit preserves nullable type/status and date without changing identity",()=>{
  const draft=projectDraft({project_id:"existing",project_location:"Pune",project_date:"2027-01-15T00:00:00.000Z",project_type:null,project_is_active:null});
  assert.equal(draft.project_date,"2027-01-15");
  const payload=projectPayload(draft);
  assert.equal(payload.project_id,undefined);
  assert.equal(payload.project_type,null);assert.equal(payload.project_is_active,null);
  assert.equal(payload.project_date,"2027-01-15T00:00:00.000Z");
});
test("whitespace-only location and invalid date are rejected; empty date stays null",()=>{
  assert.deepEqual(Object.keys(projectErrors({...projectDraft(),project_location:" ",project_date:"invalid"})),["project_location","project_date"]);
  assert.equal(projectPayload(projectDraft()).project_date,null);
});

test("project edits do not rewrite untouched timestamps or nullable fields",()=>{
  const initial=projectDraft({project_location:"Pune",project_date:"2027-01-15T12:34:56Z",project_type:null,project_is_active:null});
  assert.deepEqual(projectPayload({...initial,project_location:"Delhi"},initial),{project_location:"Delhi"});
  assert.deepEqual(projectPayload(initial,initial),{});
  assert.deepEqual(projectPayload({...initial,project_date:""},initial),{project_date:null});
});
