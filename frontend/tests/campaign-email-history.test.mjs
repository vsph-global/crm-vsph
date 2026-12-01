import test from "node:test";
import assert from "node:assert/strict";
import {emailHistoryQuery,emailHistoryCount,emailHistoryStatus,emailHistoryDate,validateEmailHistoryPage,emailHistoryColumns} from "../src/components/campaign/emailHistoryUtils.mjs";
import {createCampaignsPreviewStore} from "../src/dev/campaignsPreviewFixtures.js";
import {safeSpreadsheetValue} from "../src/components/contact/contactListUtils.js";
test("history query, count labels, dates and export metadata preserve actual values",()=>{
 const query=new URLSearchParams(emailHistoryQuery(2,"  Intro ",{sender:" Alex ",status:"FAILED",dateFrom:"2026-11-01",dateTo:""}));
 assert.equal(query.get("page"),"2");assert.equal(query.get("search"),"Intro");assert.equal(query.get("sender"),"Alex");assert.equal(query.get("summary"),"1");
 assert.equal(emailHistoryCount(0),"0");assert.equal(emailHistoryCount(undefined),"Unavailable");assert.equal(emailHistoryStatus("FAILED"),"Failed");assert.equal(emailHistoryStatus("other"),"Unknown");
 assert.ok(emailHistoryDate("2026-11-28T23:59:00Z").includes("28 Nov 2026"));assert.equal(emailHistoryDate("bad"),"Not set");
 assert.equal(safeSpreadsheetValue(emailHistoryColumns[0].value({subject:"=1+1"})),"'=1+1");
 assert.throws(()=>validateEmailHistoryPage({success:true,data:[{}],pagination:{totalRecords:1}}));
});
test("synthetic history filters, pages and independently retries details",async()=>{
 const {request}=createCampaignsPreviewStore({historyError:true,detailError:true});
 await assert.rejects(request("GET","/api/campaigns/emails"));
 const first=validateEmailHistoryPage(await request("GET","/api/campaigns/emails?summary=1"));assert.equal(first.total,24);assert.equal(first.data.length,20);assert.equal("body_html" in first.data[0],false);assert.equal("recipients" in first.data[0],false);
 assert.equal((await request("GET","/api/campaigns/emails?page=2")).data.length,4);
 const filtered=await request("GET","/api/campaigns/emails?summary=1&search=introduction&sender=Demo&status=FAILED&dateFrom=2026-11-28&dateTo=2026-11-28");assert.equal(filtered.data.length,1);assert.equal(filtered.data[0].sent_count,1);assert.equal(filtered.data[0].failed_count,1);
 await assert.rejects(request("GET","/api/campaigns/emails/preview-email-1"));const detail=await request("GET","/api/campaigns/emails/preview-email-1");assert.equal(detail.data.recipients.length,2);
});
test("mock sending is explicit, isolated, validates synthetic recipient and accepts attachments",async()=>{
 const payload={subject:"Synthetic send with file",body_html:"<p>Example</p>",sender_email:"demo@example.invalid",contact_ids:["preview-contact-a"],attachments:[{filename:"sample.txt",content:"aGVsbG8=",content_type:"text/plain"}]};
 const normal=createCampaignsPreviewStore();await assert.rejects(normal.request("POST","/api/campaigns/emails/send",payload));
 const mock=createCampaignsPreviewStore({mockSend:true});await assert.rejects(mock.request("POST","/api/campaigns/emails/send",{...payload,contact_ids:["external"]}));
 const receipt=await mock.request("POST","/api/campaigns/emails/send",payload);assert.equal(receipt.data.sent_count,1);
 const list=await mock.request("GET","/api/campaigns/emails?summary=1&search=Synthetic%20send%20with%20file");assert.equal(list.data.length,1);assert.equal(list.data[0].campaign_email_id,receipt.data.campaign_email_id);assert.equal("attachments" in list.data[0],false);
 await assert.rejects(mock.request("POST","/api/campaigns/emails/test",payload));await assert.rejects(createCampaignsPreviewStore({readonly:true,mockSend:true}).request("POST","/api/campaigns/emails/send",payload));
});
