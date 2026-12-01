import test from "node:test";
import assert from "node:assert/strict";
import {campaignDateLabel,visibleCampaignSelection,validateCampaignPage,deleteCampaignIds} from "../src/components/campaign/campaignListUtils.mjs";
import {createCampaignsPreviewStore} from "../src/dev/campaignsPreviewFixtures.js";

test("UTC date and absent values",()=>{
  assert.equal(campaignDateLabel("2026-11-28T23:30:00Z"),"28 Nov 2026");
  assert.equal(campaignDateLabel(null),"Not set");
  assert.equal(campaignDateLabel("invalid"),"Not set");
});
test("selection is deduplicated and page-local",()=>{
  assert.deepEqual(visibleCampaignSelection(["a","a","b"],[{campaign_id:"a"}]),["a"]);
});
test("malformed list responses fail instead of appearing empty",()=>{
  for(const response of [null,{success:false},{success:true,data:[],pagination:{totalRecords:-1}},{success:true,data:[{}],pagination:{totalRecords:1}}])assert.throws(()=>validateCampaignPage(response));
  assert.deepEqual(validateCampaignPage({success:true,data:[],pagination:{totalRecords:0}}),{data:[],total:0});
});
test("deletion requires exact receipts, deduplicates and continues after failures",async()=>{
  const attempted=[];
  const outcomes=await deleteCampaignIds(["a","a","b","c","d"],async id=>{
    attempted.push(id);if(id==="b")throw Error("network");if(id==="c")return {success:true};if(id==="d")return {success:true,deletedCount:0};return {success:true,deletedCount:1};
  });
  assert.deepEqual(attempted,["a","b","c","d"]);assert.deepEqual(outcomes,{deleted:["a"],failed:["b","c","d"]});
  assert.deepEqual(await deleteCampaignIds([],async()=>({success:true,deletedCount:1})),{deleted:[],failed:[]});
});
test("isolated preview paginates, searches, retries and blocks communication writes",async()=>{
  const {request}=createCampaignsPreviewStore({failFirst:true});
  await assert.rejects(request("GET","/api/campaigns"));
  const first=await request("GET","/api/campaigns?page=1&limit=20");
  assert.equal(first.data.length,20);assert.equal(first.pagination.totalRecords,28);
  assert.equal((await request("GET","/api/campaigns?page=2")).data.length,8);
  assert.equal((await request("GET","/api/campaigns?search=AMC")).data.length,1);
  assert.equal((await request("GET","/api/campaigns/emails")).data.length,20);
  for(const endpoint of ["/api/campaigns/emails/send","/api/campaigns/emails/test","/api/campaigns","https://example.invalid/api/campaigns"])await assert.rejects(request("POST",endpoint));
  const restricted=createCampaignsPreviewStore({readonly:true});
  await assert.rejects(restricted.request("DELETE","/api/campaigns/preview-campaign-1"));
});

test("preview combines discovery and preserves legacy name search",async()=>{
 const {request}=createCampaignsPreviewStore();
 const owners=await request("GET","/api/campaigns/owner-options?search=Alex");assert.deepEqual(owners.data,[{id:"preview-owner-alex",label:"Alex Example"}]);
 const mine=await request("GET","/api/campaigns?discovery=1&owner=me&dateFrom=2026-11-20&dateTo=2026-11-28&sort=created_asc");
 assert.ok(mine.data.length>0);assert.ok(mine.data.every(row=>row.campaign_user_fk==="preview-campaign-user"&&row.campaign_created_at.slice(0,10)>="2026-11-20"));
 assert.deepEqual(mine.data.map(row=>row.campaign_created_at),mine.data.map(row=>row.campaign_created_at).sort());
 const legacy=await request("GET","/api/campaigns?search=Alex");assert.equal(legacy.data.length,0);
 const discovered=await request("GET","/api/campaigns?discovery=1&search=Alex");assert.ok(discovered.data.length>0);assert.ok(discovered.data.every(row=>row.user.user_name==="Alex Example"));
});

test("relationship fixture and labels distinguish zero, restricted and unavailable",async()=>{
 const {campaignMetricLabel,campaignDetailCountLabel}=await import("../src/components/campaign/campaignListUtils.mjs");
 assert.equal(campaignMetricLabel({status:"available",count:0}),"0");
 assert.equal(campaignMetricLabel({status:"restricted"}),"Restricted");
 assert.equal(campaignMetricLabel({status:"unavailable"}),"Unavailable");
 assert.equal(campaignMetricLabel(undefined),"Unavailable");
 assert.equal(campaignDetailCountLabel(0,false),"Restricted");assert.equal(campaignDetailCountLabel(undefined,true),"Unavailable");
 const request=createCampaignsPreviewStore({relationshipAccess:"contacts"}).request;
 const detail=await request("GET","/api/campaigns/preview-campaign-1");
 assert.equal(detail.data.contacts.length,2);assert.equal("opportunities" in detail.data,false);
 assert.deepEqual(detail.data.relationshipContext.openOpportunities,{status:"restricted"});
});

test("export scope is visible-only and independently permission-gated",async()=>{
 const {campaignExportColumns,campaignsForExport}=await import("../src/components/campaign/campaignListUtils.mjs");
 const rows=[{campaign_id:"a",campaign_name:"=SUM(1,2)",relationshipContext:{contacts:{status:"available",count:0},openOpportunities:{status:"available",count:9}}},{campaign_id:"b"}];
 assert.deepEqual(campaignsForExport(rows,["a","a","foreign"]),[rows[0]]);
 assert.deepEqual(campaignsForExport(rows,[]),rows);
 const plain=campaignExportColumns();assert.deepEqual(plain.map(c=>c.label),["Name","Owner","Created"]);
 const partial=campaignExportColumns({contacts:true});assert.deepEqual(partial.map(c=>c.label),["Name","Owner","Created","Contacts"]);assert.equal(partial[3].value(rows[0]),"0");assert.equal(partial[3].value(rows[1]),"Unavailable");
 assert.deepEqual(campaignExportColumns({opportunities:true}).map(c=>c.label),["Name","Owner","Created","Open opportunities"]);
});
test("synthetic delete failure is retryable without losing confirmed receipts",async()=>{
 const {request}=createCampaignsPreviewStore({failDelete:true});
 const remove=id=>request("DELETE","/api/campaigns/"+id);
 const first=await deleteCampaignIds(["preview-campaign-1","preview-campaign-2"],remove);
 assert.deepEqual(first,{deleted:["preview-campaign-1"],failed:["preview-campaign-2"]});
 assert.deepEqual(await deleteCampaignIds(first.failed,remove),{deleted:["preview-campaign-2"],failed:[]});
 assert.equal((await request("GET","/api/campaigns")).pagination.totalRecords,26);
});
