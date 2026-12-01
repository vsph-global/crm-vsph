import test from "node:test";
import assert from "node:assert/strict";
import {buildCampaignListQuery,buildCampaignOwnerOptions,projectCampaignOwner,CampaignQueryError} from "../src/lib/campaignListQuery.js";
const scope={tenant_fk:"tenant-a"};
test("legacy picker name search and page limit remain compatible",()=>{
 const q=buildCampaignListQuery({search:"Alpha",limit:"100",page:"2",tenant_fk:"foreign"},scope,"reader");
 assert.equal(q.limit,100);assert.equal(q.skip,100);assert.equal(q.discovery,false);
 assert.deepEqual(q.where,{tenant_fk:"tenant-a",campaign_deleted_at:null,OR:[{campaign_name:{contains:"Alpha"}}]});
 assert.deepEqual(q.orderBy,[{campaign_created_at:"desc"},{campaign_id:"asc"}]);
});
test("combined authenticated ownership, search and UTC boundaries",()=>{
 const q=buildCampaignListQuery({discovery:"1",search:"Demo",owner:"me",dateFrom:"2026-11-01",dateTo:"2026-11-30",sort:"name_asc"},scope,"reader");
 assert.equal(q.where.campaign_user_fk,"reader");assert.equal(q.where.user.is.tenant_fk,"tenant-a");assert.equal(q.where.OR[1].user.is.tenant_fk,"tenant-a");
 assert.deepEqual(q.where.campaign_created_at,{gte:new Date("2026-11-01"),lt:new Date("2026-12-01")});
 assert.deepEqual(q.orderBy,[{campaign_name:"asc"},{campaign_id:"asc"}]);
 assert.equal(buildCampaignListQuery({owner:"unset"},scope,"reader").where.campaign_user_fk,null);
});
test("reject malformed and excessive queries",()=>{
 for(const query of [{page:"0"},{limit:"1001"},{page:"1000000",limit:"100"},{page:["1","2"]},{search:"x".repeat(201)},{owner:["me","foreign"]},{sort:"constructor"},{dateFrom:"2026-02-30"},{dateFrom:"2026-12-01",dateTo:"2026-11-30"},{discovery:"true"}])assert.throws(()=>buildCampaignListQuery(query,scope,"reader"),CampaignQueryError);
});
test("platform owner discovery needs tenant scope; projection verifies row tenant",()=>{
 assert.equal(buildCampaignListQuery({discovery:"1",search:"x"},{},"platform").where.OR.length,1);
 assert.throws(()=>buildCampaignListQuery({owner:"foreign"},{},"platform"),CampaignQueryError);
 assert.throws(()=>buildCampaignOwnerOptions({},{}),CampaignQueryError);
 assert.equal(projectCampaignOwner({tenant_fk:"tenant-a",user:{tenant_fk:"tenant-b",user_name:"foreign"}}).user,null);
 assert.deepEqual(projectCampaignOwner({tenant_fk:"tenant-a",user:{tenant_fk:"tenant-a",user_role:"SALES",user_name:"reader"}}).user,{user_name:"reader"});
});
test("owner options bounded and restricted to live campaigns in authenticated tenant",()=>{
 const q=buildCampaignOwnerOptions({search:"Sam"},scope);
 assert.equal(q.take,51);assert.deepEqual(q.where.user_campaigns.some,{tenant_fk:"tenant-a",campaign_deleted_at:null});assert.equal(q.where.tenant_fk,"tenant-a");assert.equal(q.where.user_name.contains,"Sam");
 assert.throws(()=>buildCampaignOwnerOptions({tenant_fk:"foreign"},scope),CampaignQueryError);
});
