import test from "node:test";
import assert from "node:assert/strict";
import {buildOpportunityListQuery,buildOpportunityFilterOptions,OpportunityQueryError} from "../src/lib/opportunityListQuery.js";
const scope={tenant_fk:"a"},grant={canViewAccounts:true};
test("legacy query defaults and tenant scope are preserved",()=>{
 const result=buildOpportunityListQuery({tenant_fk:"b",search:"deal"},scope,"me");
 assert.equal(result.limit,20);assert.deepEqual(result.where,{tenant_fk:"a",OR:[{opportunity_name:{contains:"deal"}}]});
 assert.deepEqual(result.orderBy,[{opportunity_created_at:"desc"},{opportunity_id:"asc"}]);
});
test("combined discovery filters and inclusive UTC date bounds",()=>{
 const r=buildOpportunityListQuery({discovery:"1",owner:"me",stage:"unset",account:"acct",closeFrom:"2026-12-01",closeTo:"2026-12-02",sort:"close_desc",page:"2",limit:"3",search:"deal"},scope,"user",grant);
 assert.equal(r.skip,3);assert.equal(r.where.opportunity_owner_fk,"user");assert.equal(r.where.opportunity_stage,null);
 assert.deepEqual(r.where.opportunity_account,{is:{tenant_fk:"a",account_deleted_at:null}});
 assert.equal(r.where.opportunity_close_date.gte.toISOString(),"2026-12-01T00:00:00.000Z");
 assert.equal(r.where.opportunity_close_date.lt.toISOString(),"2026-12-03T00:00:00.000Z");
 assert.equal(r.where.OR.length,3);
 assert.equal(buildOpportunityListQuery({discovery:"1",search:"deal"},scope,"user").where.OR.length,2);
});
test("reject invalid pagination, array input, unsupported enum, date and unauthorized account",()=>{
 for(const q of [{limit:"1001"},{page:"0"},{owner:["a","b"]},{stage:"NO"},{sort:"constructor"},{closeFrom:"2026-02-30"},{closeFrom:"2026-12-02",closeTo:"2026-12-01"},{account:"acct"}])
  assert.throws(()=>buildOpportunityListQuery(q,scope,"user"),OpportunityQueryError);
});
test("filter options use scoped relation and bounded stable results",()=>{
 const r=buildOpportunityFilterOptions({kind:"account",search:"name"},scope,grant);
 assert.deepEqual(r.args.where,{tenant_fk:"a",account_deleted_at:null,opportunities:{some:scope},account_name:{contains:"name"}});
 assert.equal(r.args.take,51);assert.throws(()=>buildOpportunityFilterOptions({kind:"account"},scope),OpportunityQueryError);
 assert.throws(()=>buildOpportunityFilterOptions({kind:"owner"},{}),OpportunityQueryError);
});
