import test from "node:test";
import assert from "node:assert/strict";
import {loadAccountContext,OPEN_ACCOUNT_OPPORTUNITY_STAGES} from "../src/lib/accountContext.js";
const tenant={tenant_fk:"a"},rows=[{account_id:"a1",account_owner_fk:"u1"},{account_id:"a2",account_owner_fk:"foreign"}];
const actor=grants=>({role:"SALES",user_module_access:grants});
function fake({fail=false}={}){
  const calls=[];
  return {calls,db:{user:{findMany:async args=>{calls.push(["owner",args]);return [{user_id:"u1",user_name:"Owner"}];}},contact:{groupBy:async args=>{calls.push(["contacts",args]);if(fail)throw Error("Unavailable");return [{contact_account_fk:"a1",_count:{_all:2}}];}},opportunity:{groupBy:async args=>{calls.push(["opportunities",args]);return [{opportunity_account_fk:"a1",_count:{_all:1}}];}}}};
}
test("authorized page enrichment uses three scoped queries and explicit zeroes",async()=>{
  const {db,calls}=fake();
  const data=await loadAccountContext(db,rows,actor("ACCOUNTS:VIEW|CONTACTS:VIEW|OPPORTUNITIES:VIEW"),tenant);
  assert.equal(calls.length,3);
  assert.deepEqual(calls[0][1].where,{tenant_fk:"a",user_id:{in:["u1","foreign"]}});
  assert.deepEqual(calls[1][1].where,{tenant_fk:"a",contact_deleted_at:null,contact_account_fk:{in:["a1","a2"]}});
  assert.deepEqual(calls[2][1].where,{tenant_fk:"a",opportunity_account_fk:{in:["a1","a2"]},opportunity_stage:{in:OPEN_ACCOUNT_OPPORTUNITY_STAGES}});
  assert.deepEqual(OPEN_ACCOUNT_OPPORTUNITY_STAGES,["PITCH_DONE","FOLLOW_UP","CONTRACT_OUT"]);
  assert.deepEqual(data[0].relationshipContext,{ownerName:"Owner",contacts:{status:"available",count:2},openOpportunities:{status:"available",count:1}});
  assert.deepEqual(data[1].relationshipContext,{ownerName:null,contacts:{status:"available",count:0},openOpportunities:{status:"available",count:0}});
});
test("restricted counts do not execute queries or expose numbers",async()=>{
  const {db,calls}=fake();
  const data=await loadAccountContext(db,rows,actor("ACCOUNTS:VIEW|CONTACTS:VIEW"),tenant);
  assert.equal(calls.length,2);assert.deepEqual(data[0].relationshipContext.openOpportunities,{status:"restricted"});
  const only=fake();const limited=await loadAccountContext(only.db,rows,actor("ACCOUNTS:VIEW"),tenant);
  assert.equal(only.calls.length,1);assert.deepEqual(limited[0].relationshipContext.contacts,{status:"restricted"});
});
test("aggregate failure is unavailable, not zero; sibling count survives",async()=>{
  const {db}=fake({fail:true});const [row]=await loadAccountContext(db,rows,actor("ACCOUNTS:VIEW|CONTACTS:VIEW|OPPORTUNITIES:VIEW"),tenant);
  assert.deepEqual(row.relationshipContext.contacts,{status:"unavailable"});assert.equal(row.relationshipContext.openOpportunities.count,1);
});
test("empty or platform-wide listing runs no enrichment queries",async()=>{
  const {db,calls}=fake();
  assert.deepEqual(await loadAccountContext(db,[],actor("ACCOUNTS:VIEW"),tenant),[]);
  const [row]=await loadAccountContext(db,rows,{role:"SUPER_ADMIN"},{});
  assert.equal(calls.length,0);assert.deepEqual(row.relationshipContext.contacts,{status:"unavailable"});
});
