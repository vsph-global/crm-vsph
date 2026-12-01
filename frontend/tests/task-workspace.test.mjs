import test from "node:test";
import assert from "node:assert/strict";
import { taskGroup, dayBounds, taskEditable, canComplete, safeTaskCell } from "../src/components/task/taskWorkspace.mjs";
const asOf="2026-12-01T10:00:00Z", end="2026-12-01T18:30:00Z";
test("deadline groups are exclusive; completion wins",()=>{
  const task=(due,status="TODO")=>({task_due_date:due,task_status:status});
  assert.equal(taskGroup(task("2026-12-01T09:59:59Z"),asOf,end),"overdue");
  assert.equal(taskGroup(task(asOf),asOf,end),"today");
  assert.equal(taskGroup(task(end),asOf,end),"upcoming");
  assert.equal(taskGroup(task(null),asOf,end),"unscheduled");
  assert.equal(taskGroup(task(null,"COMPLETED"),asOf,end),"completed");
  const bounds=dayBounds(new Date(asOf));assert.ok(Date.parse(bounds.day_start)<=Date.parse(asOf));assert.ok(Date.parse(bounds.day_end)>Date.parse(asOf));
});
test("quick complete respects employee transitions and manager hierarchy",()=>{
  const task={task_user_fk:"me",user:{user_role:"SALES"},task_status:"TODO"};
  assert.equal(canComplete("EMPLOYEE","me",task),true);
  assert.equal(canComplete("EMPLOYEE","other",task),false);
  assert.equal(canComplete("EMPLOYEE","me",{...task,task_status:"BLOCKED"}),false);
  assert.equal(taskEditable("ORG_ADMIN","manager",{...task,user:{user_role:"ADMIN"}}),false);
  assert.equal(canComplete("ORG_SUPER_ADMIN","owner",{...task,task_status:"COMPLETED"}),false);
});
test("CSV cells escape formula prefixes including whitespace",()=>{
  for(const text of ["=1+1","  +1","-1","@SUM(A1)","\t=1"])assert.equal(safeTaskCell(text),"'"+text);
  assert.equal(safeTaskCell("Follow up"),"Follow up");
});
