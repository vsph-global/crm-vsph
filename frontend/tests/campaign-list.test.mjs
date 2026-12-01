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
test("delete returns only whether all requests confirm; rejection is handled",async()=>{
  assert.equal(await deleteCampaignIds(["a","a"],async()=>({success:true})),true);
  assert.equal(await deleteCampaignIds(["a","b"],async id=>{if(id==="b")throw Error("network");return {success:true};}),false);
  assert.equal(await deleteCampaignIds([],async()=>({success:true})),false);
});
test("isolated preview paginates, searches, retries and blocks communication writes",async()=>{
  const {request}=createCampaignsPreviewStore({failFirst:true});
  await assert.rejects(request("GET","/api/campaigns"));
  const first=await request("GET","/api/campaigns?page=1&limit=20");
  assert.equal(first.data.length,20);assert.equal(first.pagination.totalRecords,28);
  assert.equal((await request("GET","/api/campaigns?page=2")).data.length,8);
  assert.equal((await request("GET","/api/campaigns?search=AMC")).data.length,1);
  assert.equal((await request("GET","/api/campaigns/emails")).data.length,1);
  for(const endpoint of ["/api/campaigns/emails/send","/api/campaigns/emails/test","/api/campaigns","https://example.invalid/api/campaigns"])await assert.rejects(request("POST",endpoint));
  const restricted=createCampaignsPreviewStore({readonly:true});
  await assert.rejects(restricted.request("DELETE","/api/campaigns/preview-campaign-1"));
});
