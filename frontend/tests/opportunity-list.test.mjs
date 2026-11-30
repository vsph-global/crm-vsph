import test from "node:test";
import assert from "node:assert/strict";
import {stageLabel,closeDateLabel,opportunityAmountLabel,opportunityCloseContext,opportunityContactName,visibleOpportunitySelection,deleteOpportunityIds,validOpportunityList,opportunityExportColumns,opportunitiesForExport} from "../src/components/opportunity/opportunityListUtils.mjs";
import {createOpportunitiesPreviewStore} from "../src/dev/opportunitiesPreviewFixtures.js";
test("stage and UTC date labels distinguish missing values",()=>{assert.equal(stageLabel("CLOSED_WON"),"Closed won");assert.equal(stageLabel(null),"Not set");assert.equal(closeDateLabel("2026-12-04T00:00:00Z"),"4 Dec 2026");assert.equal(closeDateLabel("bad"),"Not set");});
test("selection is unique and page local",()=>assert.deepEqual(visibleOpportunitySelection(["a","a","b"],[{opportunity_id:"a"}]),["a"]));
test("unknown deletion results are not claimed",async()=>assert.deepEqual(await deleteOpportunityIds(["a","b","c"],async id=>{if(id==="c")throw Error("network");return {success:id==="a",deletedCount:id==="a"?1:0};}),{deleted:["a"],failed:["b","c"]}));
test("fixture pagination, search and stage use full dataset",async()=>{const {request}=createOpportunitiesPreviewStore();const first=await request("GET","/api/opportunities?page=1&limit=20");assert.equal(first.data.length,20);assert.equal(first.pagination.totalRecords,28);assert.equal(validOpportunityList(first),true);assert.equal(validOpportunityList({success:true,data:[null],pagination:{totalRecords:1}}),false);const match=await request("GET","/api/opportunities?search=Final%20pilot");assert.equal(match.data[0].opportunity_name,"Final pilot");assert.ok((await request("GET","/api/opportunities?stage=CLOSED_WON")).data.every(row=>row.opportunity_stage==="CLOSED_WON"));});
test("fixture fails closed for outside requests and read-only deletes",async()=>{const {request}=createOpportunitiesPreviewStore({readOnly:true,failFirst:true});await assert.rejects(request("GET","/api/opportunities"));assert.equal((await request("GET","/api/opportunities")).success,true);await assert.rejects(request("POST","/api/opportunities"));await assert.rejects(request("DELETE","/api/opportunities/preview-opportunity-1"));await assert.rejects(request("GET","https://example.com/api/opportunities"));});

test("exact Decimal and currency labels do not guess or coerce",()=>{
  assert.equal(opportunityAmountLabel("9999999999999999.99","INR"),"INR 9,999,999,999,999,999.99");
  assert.equal(opportunityAmountLabel("0","USD"),"USD 0.00");
  assert.equal(opportunityAmountLabel(null,"INR"),"Not set");
  assert.equal(opportunityAmountLabel("120",null),"Not set");
  assert.equal(opportunityAmountLabel("NaN","USD"),"Not set");
  assert.equal(opportunityContactName({contact_firstname:"Riya",contact_lastname:"Sharma"}),"Riya Sharma");
});
test("close urgency is UTC calendar-based and only for open stages",()=>{
  const now=new Date("2026-12-01T23:59:00Z");
  assert.deepEqual(opportunityCloseContext("2026-11-30T00:00:00Z","FOLLOW_UP",now),{kind:"overdue",label:"Overdue · 1d"});
  assert.deepEqual(opportunityCloseContext("2026-12-01T00:00:00Z","PITCH_DONE",now),{kind:"today",label:"Due today"});
  assert.deepEqual(opportunityCloseContext("2026-12-08T00:00:00Z","CONTRACT_OUT",now),{kind:"soon",label:"Due in 7d"});
  for(const stage of ["CLOSED_WON","CLOSED_LOST",null])assert.equal(opportunityCloseContext("2026-11-30",stage,now),null);
  assert.equal(opportunityCloseContext("2026-12-09","PITCH_DONE",now),null);
});
test("fixture list and direct detail both redact restricted linked records",async()=>{
  const {request}=createOpportunitiesPreviewStore({readOnly:true});
  for(const row of [(await request("GET","/api/opportunities")).data[0],(await request("GET","/api/opportunities/preview-opportunity-1")).data]){
    assert.equal(row.opportunity_account,null);assert.equal(row.opportunity_contact,null);assert.equal(row.opportunity_account_fk,null);assert.equal(row.opportunity_contact_fk,null);
  }
});

test("export scope is page-local and permissions gate related fields",()=>{
 const rows=[{opportunity_id:"a",opportunity_name:"=2+2",opportunity_value:"9999999999999999.99",opportunity_currency:"INR",opportunity_account:{account_name:"Secret"},opportunity_contact:{contact_firstname:"Hidden"}},{opportunity_id:"b"}];
 assert.deepEqual(opportunitiesForExport(rows,["a","a","outside"]),[rows[0]]);
 assert.deepEqual(opportunitiesForExport(rows,[]),rows);
 const fields=opportunityExportColumns().map(c=>c.value(rows[0]));
 assert.equal(fields[2],"INR 9,999,999,999,999,999.99");assert.equal(fields[5],"");assert.equal(fields[6],"");
 const permitted=opportunityExportColumns({canViewAccounts:true,canViewContacts:true}).map(c=>c.value(rows[0]));
 assert.equal(permitted[5],"Secret");assert.equal(permitted[6],"Hidden");
});
test("deletion confirmation requires exactly one affected record, never a malformed or lost response",async()=>{
 const responses={a:{success:true,deletedCount:1},b:{success:true},c:{success:true,deletedCount:0},d:{success:true,deletedCount:2},e:{success:false,deletedCount:1}};
 const attempted=[];
 const result=await deleteOpportunityIds(["a","a","b","c","d","e","f"],async id=>{attempted.push(id);if(id==="f")throw Error("lost");return responses[id];});
 assert.deepEqual(attempted,["a","b","c","d","e","f"]);assert.deepEqual(result,{deleted:["a"],failed:["b","c","d","e","f"]});
});
