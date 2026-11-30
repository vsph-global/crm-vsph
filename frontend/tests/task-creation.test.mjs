import test from "node:test";
import assert from "node:assert/strict";
import {taskDraft,taskErrors,taskPayload} from "../src/components/task/taskCreationUtils.js";
test("new employee tasks are personal; admin must select employee",()=>{
  const personal=taskDraft(null,"EMPLOYEE","self");
  assert.equal(personal.task_user_fk,"self");
  assert.deepEqual(taskPayload({...personal,task_subject:" Follow up "},null,"EMPLOYEE","self"),{task_subject:"Follow up",task_description:"",task_priority:"NORMAL",task_due_date:null});
  assert.equal(taskErrors(taskDraft(null,"ORG_ADMIN","manager"),"ORG_ADMIN").task_user_fk,"Choose an employee.");
});
test("editing only subject preserves exact deadline, assignee, status and progress",()=>{
  const record={task_subject:"Old",task_due_date:"2027-01-15T13:45:22.123Z",task_user_fk:"worker",task_status:"IN_PROGRESS",task_progress:25};
  const draft=taskDraft(record,"ORG_ADMIN","manager");
  assert.deepEqual(taskPayload({...draft,task_subject:"New"},record,"ORG_ADMIN","manager"),{task_subject:"New"});
});
test("progress is integer and independent of explicit status",()=>{
  const draft={...taskDraft(null,"ORG_ADMIN","manager"),task_subject:"Task",task_user_fk:"worker",task_progress:"100",task_status:"TODO"};
  assert.deepEqual(taskErrors(draft,"ORG_ADMIN"),{});
  assert.equal(taskPayload(draft,null,"ORG_ADMIN","manager").task_status,"TODO");
  assert.equal(taskPayload(draft,null,"ORG_ADMIN","manager").task_progress,100);
  assert.ok(taskErrors({...draft,task_progress:"5.5"},"ORG_ADMIN").task_progress);
});
