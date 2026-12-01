import test from "node:test";
import assert from "node:assert/strict";
import { taskMoves, taskMovePayload, laneQuery, mayRescheduleTask } from "../src/components/task/taskWorkspace.mjs";
const task={task_id:"t",task_user_fk:"u",task_assigned_by_fk:"u",user:{user_role:"USER"},task_status:"BLOCKED"};
test("employee moves mirror server transitions and require edit grant",()=>{
  assert.deepEqual(taskMoves("EMPLOYEE","u",task),["TODO","IN_PROGRESS"]);
  assert.deepEqual(taskMoves("EMPLOYEE","u",{...task,task_status:"COMPLETED"}),["IN_PROGRESS"]);
  assert.deepEqual(taskMoves("EMPLOYEE","other",task),[]);
  assert.deepEqual(taskMoves("EMPLOYEE","u",task,false),[]);
  assert.deepEqual(taskMoves("ORG_ADMIN","admin",{...task,user:{user_role:"ADMIN"}}),[]);
  assert.ok(taskMoves("ORG_ADMIN","admin",task).includes("COMPLETED"));
  assert.deepEqual(taskMovePayload("COMPLETED"),{task_status:"COMPLETED",task_progress:100});
  assert.deepEqual(taskMovePayload("IN_PROGRESS"),{task_status:"IN_PROGRESS"});
});
test("lane query preserves shared scope, filters, boundaries and pagination",()=>{
  const filters={search:"Atlas",status:"",priority:"HIGH",deadline:"overdue",sort:"due_desc"};
  const bounds={day_start:"2026-12-01T00:00:00Z",day_end:"2026-12-02T00:00:00Z"};
  const q=new URLSearchParams(laneQuery(filters,"all","employee","TODO",2,5,bounds));
  assert.equal(q.get("status"),"TODO");assert.equal(q.get("search"),"Atlas");assert.equal(q.get("priority"),"HIGH");
  assert.equal(q.get("deadline"),"overdue");assert.equal(q.get("sort"),"due_desc");
  assert.equal(q.get("assigned_to"),"employee");assert.equal(q.get("page"),"2");assert.equal(q.get("limit"),"5");
  assert.equal(q.get("day_start"),bounds.day_start);
  assert.equal(laneQuery({...filters,status:"BLOCKED"},"all","","TODO",1,5,bounds),null);
  assert.equal(new URLSearchParams(laneQuery(filters,"mine","employee","TODO",1,5,bounds)).has("assigned_to"),false);
});
test("only employee-created open own tasks can be rescheduled",()=>{
  assert.equal(mayRescheduleTask("EMPLOYEE","u",task,true),true);
  assert.equal(mayRescheduleTask("EMPLOYEE","u",{...task,task_assigned_by_fk:"manager"},true),false);
  assert.equal(mayRescheduleTask("EMPLOYEE","u",{...task,task_status:"COMPLETED"},true),false);
  assert.equal(mayRescheduleTask("EMPLOYEE","u",task,false),false);
});
