import test from "node:test";
import assert from "node:assert/strict";
import {STARTER_TEMPLATES,templateData,templateSnapshot,targetUpdate,isTemplateManager} from "../src/lib/taskTemplates.js";
test("templates enforce role, bounded inputs and ordinary/target shape",()=>{
  assert.equal(isTemplateManager({orgRole:"ORG_ADMIN",tenantFk:"t"}),true);
  assert.equal(isTemplateManager({orgRole:"EMPLOYEE",tenantFk:"t"}),false);
  assert.equal(isTemplateManager({orgRole:"PLATFORM_SUPERADMIN"}),false);
  assert.equal(templateData({name:"A",subject:"B"}).target,null);
  for(const target of [0,-1,1.1,"10",1000000001])assert.throws(()=>templateData({name:"A",subject:"B",target,unit:"calls"}));
  assert.throws(()=>templateData({name:"A",subject:"B",target:10,unit:""}));
  assert.throws(()=>templateData({name:"A",subject:"B",due_days:366}));
  assert.equal(templateData({name:" A ",subject:" B ",target:10,unit:"calls"}).name,"A");
});
test("starter snapshot copies target and deadline without mutating template",()=>{
  const template=STARTER_TEMPLATES.find(t=>t.template_id==="starter-outreach-20");
  const task=templateSnapshot(template,new Date("2026-12-01T00:00:00Z"));
  assert.equal(task.task_target,20);assert.equal(task.task_quantity,0);assert.equal(task.task_status,"TODO");assert.equal(task.task_due_date.toISOString(),"2026-12-02T00:00:00.000Z");
  assert.equal(template.target,20);
});
test("measured progress derives from quantity, completion remains explicit",()=>{
  const current={task_target:20,task_quantity:0,task_status:"TODO",task_revision:2};
  assert.deepEqual(targetUpdate(current,{task_quantity:12,task_revision:2},{}),{task_quantity:12,task_progress:60});
  assert.deepEqual(targetUpdate(current,{task_quantity:25,task_revision:2},{}),{task_quantity:25,task_progress:100});
  assert.throws(()=>targetUpdate(current,{task_quantity:2,task_revision:1},{}),e=>e.status===409);
  assert.throws(()=>targetUpdate(current,{task_progress:100},{}));
  assert.throws(()=>targetUpdate(current,{}, {task_status:"COMPLETED"}));
  assert.throws(()=>targetUpdate({...current,task_status:"COMPLETED",task_quantity:20},{task_quantity:5,task_revision:2},{}));
  assert.equal(targetUpdate({...current,task_status:"COMPLETED",task_quantity:20},{task_quantity:5,task_revision:2},{task_status:"IN_PROGRESS"}).task_progress,25);
});
