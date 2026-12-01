import test from "node:test";
import assert from "node:assert/strict";
import {buildEmailHistoryQuery,EmailHistoryQueryError,emailHistorySummarySelect,projectEmailHistorySender} from "../src/lib/campaignEmailHistoryQuery.js";
const tenant={tenant_fk:"a"};
test("subject, sender, status and UTC date filters apply before bounded paging",()=>{
 const q=buildEmailHistoryQuery({search:"Hello",sender:"Demo",status:"FAILED",dateFrom:"2026-11-01",dateTo:"2026-11-30",page:"2",limit:"20",summary:"1",tenant_fk:"b"},tenant);
 assert.equal(q.skip,20);assert.equal(q.summary,true);assert.equal(q.where.tenant_fk,"a");assert.deepEqual(q.where.subject,{contains:"Hello"});
 assert.equal(q.where.OR[1].sender.is.tenant_fk,"a");assert.equal(q.where.OR[1].sender.is.user_deleted_at,null);assert.equal(q.where.status,"FAILED");
 assert.deepEqual(q.where.created_at,{gte:new Date("2026-11-01"),lt:new Date("2026-12-01")});assert.deepEqual(q.orderBy,[{created_at:"desc"},{campaign_email_id:"asc"}]);
});
test("malformed, unsupported and excessive inputs fail",()=>{
 for(const query of [{page:"0"},{limit:"101"},{page:"1000000",limit:"100"},{search:["a","b"]},{sender:"a".repeat(201)},{status:"PENDING"},{dateFrom:"2026-02-30"},{dateFrom:"2026-12-01",dateTo:"2026-11-30"},{summary:"2"}])assert.throws(()=>buildEmailHistoryQuery(query,tenant),EmailHistoryQueryError);
});
test("summary excludes bodies and recipients; sender projection does not leak other tenants",()=>{
 for(const field of ["body_html","body_text","recipients","error"])assert.equal(Object.hasOwn(emailHistorySummarySelect,field),false);
 assert.equal(projectEmailHistorySender({tenant_fk:"a",sender:{tenant_fk:"b",user_name:"Private"}}).sender,null);
 assert.equal(projectEmailHistorySender({tenant_fk:"a",sender:{tenant_fk:"a",user_deleted_at:new Date(),user_name:"Deleted"}}).sender,null);
 assert.deepEqual(projectEmailHistorySender({tenant_fk:"a",sender:{tenant_fk:"a",user_role:"SALES",user_name:"Demo",user_deleted_at:null}}).sender,{user_name:"Demo"});
 assert.equal(buildEmailHistoryQuery({sender:"x"},{}).where.OR.length,1);
});
