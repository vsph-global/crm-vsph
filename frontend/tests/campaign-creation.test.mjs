import test from "node:test";
import assert from "node:assert/strict";
import * as campaign from "../src/components/campaign/campaignCreationUtils.js";
test("new campaign defaults to signed-in owner; edits preserve recorded or unassigned owner",()=>{
  assert.deepEqual(campaign.campaignDraft(null,"actor"),{campaign_name:"",campaign_user_fk:"actor"});
  assert.equal(campaign.campaignDraft({campaign_name:"Existing",campaign_user_fk:"other"},"actor").campaign_user_fk,"other");
  assert.equal(campaign.campaignDraft({campaign_name:"Existing",campaign_user_fk:null},"actor").campaign_user_fk,"");
});
test("name validation trims whitespace and follows the server length limit",()=>{
  assert.equal(campaign.campaignNameError("  "),"Enter a campaign name.");
  assert.equal(campaign.campaignNameError("a".repeat(192)),"Use at most 191 characters.");
  assert.equal(campaign.campaignNameError("  Outreach  "),"");
});
test("payload contains only campaign name and exact owner ID",()=>{
  assert.deepEqual(campaign.campaignPayload({campaign_name:" Outreach ",campaign_user_fk:"owner-2",tenant_fk:"ignored"}),{campaign_name:"Outreach",campaign_user_fk:"owner-2"});
  assert.equal(campaign.campaignPayload({campaign_name:"Outreach",campaign_user_fk:""}).campaign_user_fk,null);
});
