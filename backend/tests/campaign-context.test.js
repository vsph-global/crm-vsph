import test from "node:test";
import assert from "node:assert/strict";
import {loadCampaignContext,loadCampaignDetailContext} from "../src/lib/campaignContext.js";
const tenant={tenant_fk:"a"};
const rows=[{campaign_id:"p1",tenant_fk:"a",campaign_deleted_at:null},{campaign_id:"p2",tenant_fk:"a",campaign_deleted_at:null}];
const user=grants=>({role:"SALES",user_module_access:grants});
function db({failContacts=false}={}){
 const calls=[];
 return {calls,contact:{groupBy:async args=>{calls.push(["contacts",args]);if(failContacts)throw Error("unavailable");return [{contact_campaign_fk:"p1",_count:{_all:2}}];}},opportunity:{groupBy:async args=>{calls.push(["opportunities",args]);return [{opportunity_campaign_id:"p1",opportunity_stage:"FOLLOW_UP",_count:{_all:3}},{opportunity_campaign_id:"p1",opportunity_stage:"CLOSED_WON",_count:{_all:4}},{opportunity_campaign_id:"p1",opportunity_stage:null,_count:{_all:1}}];}}};
}
test("page-bounded tenant-local aggregation distinguishes open and total",async()=>{
 const prisma=db(),out=await loadCampaignContext(prisma,rows,user("CAMPAIGNS:VIEW|CONTACTS:VIEW|OPPORTUNITIES:VIEW"),tenant,{context:true});
 assert.equal(prisma.calls.length,2);
 assert.deepEqual(prisma.calls[0][1].where,{tenant_fk:"a",contact_deleted_at:null,contact_campaign_fk:{in:["p1","p2"]}});
 assert.deepEqual(prisma.calls[1][1].where,{tenant_fk:"a",opportunity_campaign_id:{in:["p1","p2"]}});
 assert.deepEqual(out[0]._count,{contacts:2,opportunities:8});
 assert.deepEqual(out[0].relationshipContext,{contacts:{status:"available",count:2},openOpportunities:{status:"available",count:3}});
 assert.deepEqual(out[1].relationshipContext,{contacts:{status:"available",count:0},openOpportunities:{status:"available",count:0}});
});
test("denied related VIEW never issues queries or discloses legacy counts",async()=>{
 const prisma=db(),out=await loadCampaignContext(prisma,rows,user("CAMPAIGNS:VIEW|CONTACTS:EDIT"),tenant,{context:true});
 assert.equal(prisma.calls.length,0);assert.deepEqual(out[0]._count,{});assert.deepEqual(out[0].relationshipContext,{contacts:{status:"restricted"},openOpportunities:{status:"restricted"}});
 const partial=await loadCampaignContext(prisma,rows,user("CAMPAIGNS:VIEW|OPPORTUNITIES:VIEW"),tenant);
 assert.equal(prisma.calls.length,1);assert.deepEqual(partial[0]._count,{opportunities:8});assert.equal(partial[0].relationshipContext,undefined);
});
test("failed aggregation is unavailable, not zero; independent metric survives",async()=>{
 const prisma=db({failContacts:true}),out=await loadCampaignContext(prisma,rows,user("CAMPAIGNS:VIEW|CONTACTS:VIEW|OPPORTUNITIES:VIEW"),tenant,{context:true});
 assert.deepEqual(out[0].relationshipContext.contacts,{status:"unavailable"});assert.deepEqual(out[0]._count,{opportunities:8});
});
test("platform scope, foreign/deleted parent and empty pages do not leak counts",async()=>{
 const prisma=db(),actor={role:"SUPER_ADMIN"};
 const out=await loadCampaignContext(prisma,rows,actor,{}, {context:true});
 assert.equal(prisma.calls.length,0);assert.deepEqual(out[0].relationshipContext.contacts,{status:"unavailable"});
 const invalid=[{...rows[0],tenant_fk:"b"},{...rows[1],campaign_deleted_at:new Date()}];
 const excluded=await loadCampaignContext(prisma,invalid,actor,tenant,{context:true});
 assert.equal(prisma.calls.length,0);assert.deepEqual(excluded[0]._count,{});assert.deepEqual(excluded[1]._count,{});
 assert.deepEqual(await loadCampaignContext(prisma,[],actor,tenant),[]);
});

test("detail collections are independently gated and use authorized parent tenant",async()=>{
 const calls=[];
 const prisma={contact:{findMany:async args=>{calls.push(["contacts",args]);return [{contact_id:"c1"}];}},opportunity:{findMany:async args=>{calls.push(["opportunities",args]);return [{opportunity_id:"o1",opportunity_stage:"FOLLOW_UP"},{opportunity_id:"o2",opportunity_stage:"CLOSED_WON"}];}}};
 const denied=await loadCampaignDetailContext(prisma,rows[0],user("CAMPAIGNS:VIEW"));
 assert.equal(calls.length,0);assert.equal("contacts" in denied,false);assert.equal("opportunities" in denied,false);assert.deepEqual(denied._count,{});
 const partial=await loadCampaignDetailContext(prisma,rows[0],user("CAMPAIGNS:VIEW|OPPORTUNITIES:VIEW"));
 assert.equal(calls.length,1);assert.deepEqual(calls[0][1].where,{tenant_fk:"a",opportunity_campaign_id:"p1"});
 assert.equal("contacts" in partial,false);assert.deepEqual(partial._count,{opportunities:2});assert.equal(partial.relationshipContext.openOpportunities.count,1);
 const full=await loadCampaignDetailContext(prisma,rows[0],{role:"SUPER_ADMIN"});
 assert.deepEqual(calls[1][1].where,{tenant_fk:"a",contact_campaign_fk:"p1",contact_deleted_at:null});assert.deepEqual(full._count,{contacts:1,opportunities:2});
});
