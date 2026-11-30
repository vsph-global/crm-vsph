import test from "node:test";
import assert from "node:assert/strict";
import {buildContactListQuery,buildContactFilterOptions,ContactQueryError} from "../src/lib/contactListQuery.js";
const scope={tenant_fk:"tenant-a"};
test("combined contact query preserves scope, soft deletion and deterministic order",()=>{
  const q=buildContactListQuery({page:"2",limit:"20",search:"  Ada ",owner:"me",relationshipStage:"QUALIFIED",callStatus:"unset",account:"a",sort:"name_asc"},scope,"actor");
  assert.equal(q.skip,20);
  assert.equal(q.where.tenant_fk,"tenant-a");
  assert.equal(q.where.contact_deleted_at,null);
  assert.equal(q.where.contact_owner_fk,"actor");
  assert.equal(q.where.contact_relationship_stage,"QUALIFIED");
  assert.equal(q.where.contact_call_status,null);
  assert.equal(q.where.contact_account_fk,"a");
  assert.deepEqual(q.where.account,{is:scope});
  assert.equal(q.where.OR[0].contact_firstname.contains,"Ada");
  assert.deepEqual(q.orderBy,[{contact_firstname:"asc"},{contact_lastname:"asc"},{contact_id:"asc"}]);
});
test("defaults preserve creation order; unset and explicit owner filters are distinct",()=>{
  assert.deepEqual(buildContactListQuery({},scope,"actor").orderBy,[{contact_created_at:"desc"},{contact_id:"asc"}]);
  assert.equal(buildContactListQuery({owner:"unset"},scope,"actor").where.contact_owner_fk,null);
  assert.deepEqual(buildContactListQuery({owner:"other"},scope,"actor").where.contact_owner,{is:scope});
});
test("invalid and repeated filter parameters fail closed",()=>{
  for(const query of [{page:"0"},{page:"1x"},{page:"1000000",limit:"1000"},{limit:"1001"},{owner:["a","b"]},{search:{x:"a"}},{search:"a".repeat(201)},{relationshipStage:"CONNECTED"},{callStatus:"QUALIFIED"},{sort:"__proto__"},{tenant_fk:"foreign"},{"owner[]":"a"}])assert.throws(()=>buildContactListQuery(query,scope,"actor"),ContactQueryError);
});
test("filter options scope both linked contact and related record and return bounded projection",()=>{
  const q=buildContactFilterOptions({kind:"owner",search:"Sales"},scope);
  assert.equal(q.model,"user");
  assert.deepEqual(q.args.where,{...scope,user_owned_contacts:{some:{...scope,contact_deleted_at:null}},user_name:{contains:"Sales"}});
  assert.deepEqual(q.args.select,{user_id:true,user_name:true});
  assert.equal(q.args.take,51);
  assert.throws(()=>buildContactFilterOptions({kind:"invalid"},scope),ContactQueryError);
});
