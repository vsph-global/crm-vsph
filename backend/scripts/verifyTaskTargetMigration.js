// CI-only fixture in the isolated loopback database. Never execute against production.
import assert from "node:assert/strict";
const url=new URL(process.env.DATABASE_URL);
assert.equal(process.env.RUN_DB_TESTS,"1");
assert.equal(process.env.NODE_ENV,"test");
assert.equal(url.hostname,"127.0.0.1");
assert.equal(url.pathname,"/crm_release_test");
assert.equal(process.env.DATABASE_HOST,"127.0.0.1");
assert.equal(process.env.DATABASE_NAME,"crm_release_test");
const {prisma}=await import("../src/lib/prisma.js");
const tenant="crm041-migration-tenant",id="crm041-migration-task",history="crm041-migration-history";
try{
  if(process.argv[2]==="before"){
    await prisma.$executeRaw`INSERT INTO tenants (tenant_id,tenant_name,tenant_code,tenant_updated_at) VALUES (${tenant}, 'Legacy migration fixture', 'CRM041-MIGRATION', CURRENT_TIMESTAMP(3))`;
    await prisma.$executeRaw`INSERT INTO tasks (task_id,tenant_fk,task_subject,task_status,task_progress,task_due_date,task_updated_at) VALUES (${id},${tenant},'Legacy ordinary task','IN_PROGRESS',37,NULL,CURRENT_TIMESTAMP(3))`;
    await prisma.$executeRaw`INSERT INTO task_updates (task_update_id,tenant_fk,task_fk,previous_status,new_status,previous_progress,new_progress,note) VALUES (${history},${tenant},${id},'TODO','IN_PROGRESS',0,37,'Legacy history')`;
    console.log("Created pre-migration ordinary task and history.");
  }else if(process.argv[2]==="after"){
    const task=await prisma.task.findUnique({where:{task_id:id},include:{task_updates:true}});
    assert.equal(task.task_subject,"Legacy ordinary task");
    assert.equal(task.task_status,"IN_PROGRESS");assert.equal(task.task_progress,37);assert.equal(task.task_due_date,null);
    for(const key of ["task_template_key","task_template_name","task_category","task_target","task_unit","task_quantity"])assert.equal(task[key],null,key);
    assert.equal(task.task_revision,0);assert.equal(task.task_updates.length,1);
    assert.equal(task.task_updates[0].note,"Legacy history");assert.equal(task.task_updates[0].new_progress,37);
    assert.equal(task.task_updates[0].previous_quantity,null);assert.equal(task.task_updates[0].new_quantity,null);
    await prisma.task_update.deleteMany({where:{task_fk:id,tenant_fk:tenant}});
    await prisma.task.deleteMany({where:{task_id:id,tenant_fk:tenant}});
    await prisma.tenant.delete({where:{tenant_id:tenant}});
    console.log("PASS: populated pre-migration ordinary task and history preserved.");
  }else throw Error("Expected before or after.");
}finally{await prisma.$disconnect();}
