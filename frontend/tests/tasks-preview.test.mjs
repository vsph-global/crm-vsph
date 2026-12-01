import test from "node:test";
import assert from "node:assert/strict";
import {createTasksPreviewStore} from "../src/dev/tasksPreviewFixtures.js";
import {dayBounds} from "../src/components/task/taskWorkspace.mjs";
const now=()=>new Date("2026-12-01T10:00:00Z");
const query="/api/tasks?"+new URLSearchParams({workspace:"1",...dayBounds(now()),limit:"5"});
test("preview counts across pages and scopes employee data",async()=>{
  const manager=createTasksPreviewStore({now});
  const list=await manager.request("GET",query);
  assert.equal(list.data.length,5);assert.equal(list.pagination.totalRecords,28);
  assert.equal(list.summary.active,21);
  const employee=createTasksPreviewStore({employee:true,now});
  const mine=await employee.request("GET",query+"&assigned_to=task-colleague");
  assert.equal(mine.pagination.totalRecords,14);
  assert.ok(mine.data.every(t=>t.task_user_fk===employee.actor.user_id));
  assert.equal((await employee.request("POST","/api/tasks",{task_subject:"Bad",task_user_fk:"task-colleague"})).success,false);
  const created=await employee.request("POST","/api/tasks",{task_subject:"Personal"});
  assert.equal(created.task_user_fk,employee.actor.user_id);
  assert.equal((await employee.request("PATCH","/api/tasks/"+created.task_id,{task_status:"COMPLETED",task_progress:100})).success,true);
});
test("preview rejects writes in read-only mode and never forwards external URLs",async()=>{
  const store=createTasksPreviewStore({employee:true,readonly:true,now});
  assert.equal((await store.request("POST","/api/tasks",{task_subject:"Denied"})).success,false);
  await assert.rejects(store.request("GET","https://external.invalid/api/tasks"));
});
