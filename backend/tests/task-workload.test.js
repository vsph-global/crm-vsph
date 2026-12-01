import test from "node:test";
import assert from "node:assert/strict";
import {workloadPlan,workloadCounts,isWorkloadManager} from "../src/lib/taskWorkload.js";
const now=new Date("2026-12-01T10:00:00Z");
const query={day_start:"2026-12-01T00:00:00.000Z",day_end:"2026-12-02T00:00:00.000Z",page:"2",limit:"10",search:"  Maya  ",tenant_fk:"foreign"};
test("workload requires org manager and bounds member page, ignores tenant override",()=>{
  assert.equal(isWorkloadManager({orgRole:"ORG_ADMIN",tenantFk:"t"}),true);
  assert.equal(isWorkloadManager({orgRole:"EMPLOYEE",tenantFk:"t"}),false);
  assert.equal(isWorkloadManager({orgRole:"PLATFORM_SUPERADMIN",tenantFk:"t"}),false);
  const p=workloadPlan(query,"t","manager",now);
  assert.equal(p.skip,10);assert.deepEqual(p.userWhere,{tenant_fk:"t",user_deleted_at:null,user_name:{contains:"Maya"}});
  assert.deepEqual(p.where.AND[0],{tenant_fk:"t",task_deleted_at:null});
  for(const q of [{...query,limit:"51"},{...query,limit:["1","50"]},{...query,search:["a"]},{...query,page:"0"}])assert.throws(()=>workloadPlan(q,"t","manager",now));
});
test("counts combine status and deadline aggregates, include zero-task members",()=>{
  const group=(task_user_fk,task_status,n)=>({task_user_fk,task_status,_count:{_all:n}});
  const counts=workloadCounts([group("u","TODO",30),group("u","BLOCKED",2),group("u","COMPLETED",5)], [group("u",null,8)], [group("u",null,9)]);
  assert.deepEqual(counts.forUser("u"),{total:37,active:32,TODO:30,IN_PROGRESS:0,BLOCKED:2,COMPLETED:5,overdue:8,dueToday:9});
  assert.equal(counts.forUser("empty").total,0);
});
