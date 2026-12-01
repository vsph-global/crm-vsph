import test from "node:test";
import assert from "node:assert/strict";
import {randomUUID} from "node:crypto";
test("workspace HTTP scopes counts and task writes to tenant, role and grants",{skip:process.env.RUN_DB_TESTS!=="1",timeout:120000},async()=>{
  assert.equal(process.env.DATABASE_NAME,"crm_release_test");
  const url=new URL(process.env.DATABASE_URL);assert.equal(url.hostname,"127.0.0.1");assert.equal(url.pathname,"/crm_release_test");
  const {prisma}=await import("../src/lib/prisma.js");
  const {app}=await import("../src/server.js");
  const {hashPassword}=await import("../src/lib/passwords.js");
  const {signSessionToken}=await import("../src/lib/session.js");
  const stamp=randomUUID().replaceAll("-","").slice(0,16),tenants=[];let server;
  try{
    async function tenant(suffix){
      const org=await prisma.tenant.create({data:{tenant_name:"Task test "+suffix,tenant_code:"T"+stamp+suffix,tenant_sync_status:"TEST"}});
      tenants.push(org.tenant_id);
      await prisma.organization_app_entitlement.create({data:{tenant_fk:org.tenant_id,app_code:"CRM",entitlement_status:"ACTIVE",last_synced_at:new Date()}});
      return org;
    }
    const a=await tenant("A"),b=await tenant("B");
    const user=(org,name,role,grants)=>prisma.user.create({data:{tenant_fk:org.tenant_id,user_name:name,user_email:stamp+"."+name+"@example.test",user_password:password,user_role:role,user_module_access:grants}});
    const password=await hashPassword("TestPassword123!");
    const manager=await user(a,"manager","ADMIN",null),employee=await user(a,"employee","SALES","TASKS:VIEW,CREATE,EDIT"),peer=await user(a,"peer","SALES","TASKS:VIEW"),foreign=await user(b,"foreign","SALES","TASKS:VIEW"),denied=await user(a,"denied","SALES","CONTACTS:VIEW");
    const now=new Date(),start=new Date(now),end=new Date(now);start.setUTCHours(0,0,0,0);end.setUTCHours(24,0,0,0);
    const make=(org,actor,name,extra={})=>prisma.task.create({data:{tenant_fk:org.tenant_id,task_user_fk:actor.user_id,task_subject:name,task_due_date:null,task_status:"TODO",...extra}});
    const own=await make(a,employee,"Own overdue",{task_priority:"HIGH",task_due_date:new Date(now.getTime()-60000)});
    const blocked=await make(a,employee,"Own blocked",{task_status:"BLOCKED"});
    const done=await make(a,employee,"Own done",{task_status:"COMPLETED",task_completed_at:now});
    const other=await make(a,peer,"Peer task");
    const outside=await make(b,foreign,"Outside");
    await make(a,employee,"Deleted",{task_deleted_at:now});
    server=app.listen(0,"127.0.0.1");await new Promise((resolve,reject)=>{server.once("listening",resolve);server.once("error",reject);});
    const base="http://127.0.0.1:"+server.address().port;
    async function request(actor,path,method="GET",body){
      const r=await fetch(base+path,{method,signal:AbortSignal.timeout(20000),headers:{Authorization:"Bearer "+signSessionToken(actor),"Content-Type":"application/json"},...(body?{body:JSON.stringify(body)}:{})});
      return {status:r.status,body:await r.json()};
    }
    const query="/api/tasks?"+new URLSearchParams({workspace:"1",day_start:start.toISOString(),day_end:end.toISOString(),limit:"1"});
    const personal=await request(employee,query+"&assigned_to="+peer.user_id+"&tenant_fk="+b.tenant_id);
    assert.equal(personal.status,200,JSON.stringify(personal.body));assert.equal(personal.body.pagination.totalRecords,3);
    assert.equal(personal.body.data.length,1);assert.equal(personal.body.summary.active,2);assert.equal(personal.body.summary.overdue,1);assert.equal(personal.body.summary.completedToday,1);
    const team=await request(manager,query);assert.equal(team.status,200);assert.equal(team.body.pagination.totalRecords,4);
    const filtered=await request(manager,query+"&priority=HIGH&deadline=overdue");assert.equal(filtered.body.pagination.totalRecords,1);assert.equal(filtered.body.data[0].task_id,own.task_id);
    assert.equal((await request(employee,query+"&limit=101")).status,400);
    assert.equal((await request(denied,query)).status,403);
    assert.equal((await request(employee,"/api/tasks/"+other.task_id)).status,403);
    assert.equal((await request(employee,"/api/tasks/"+outside.task_id)).status,404);
    assert.equal((await request(employee,"/api/tasks","POST",{task_subject:"Forbidden",task_user_fk:peer.user_id})).status,403);
    const self=await request(employee,"/api/tasks","POST",{task_subject:"Self assigned"});assert.equal(self.status,201);assert.equal(self.body.task_user_fk,employee.user_id);
    const inactive=await user(a,"inactive","SALES","TASKS:VIEW");await prisma.user.update({where:{user_id:inactive.user_id},data:{user_status:false}});
    assert.equal((await request(manager,"/api/tasks","POST",{task_subject:"Inactive",task_user_fk:inactive.user_id})).status,400);
    const assigned=await request(manager,"/api/tasks","POST",{task_subject:"Assigned",task_user_fk:peer.user_id});assert.equal(assigned.status,201);assert.equal(assigned.body.task_user_fk,peer.user_id);
    assert.equal((await request(employee,"/api/tasks/"+blocked.task_id,"PATCH",{task_status:"COMPLETED",task_progress:100})).status,400);
    assert.equal((await request(employee,"/api/tasks/"+own.task_id,"PATCH",{task_status:"COMPLETED",task_progress:100})).status,200);
    const updated=await prisma.task.findUnique({where:{task_id:own.task_id},include:{task_updates:true}});assert.equal(updated.task_progress,100);assert.equal(updated.task_status,"COMPLETED");assert.equal(updated.task_updates.length,1);
    assert.equal((await request(employee,"/api/tasks/"+done.task_id,"DELETE")).status,403);
    assert.equal((await request(manager,"/api/tasks?limit=100")).body.pagination.totalRecords,6);
  }finally{
    if(server)await new Promise(resolve=>server.close(resolve));
    if(tenants.length){const where={tenant_fk:{in:tenants}};await prisma.task_update.deleteMany({where});await prisma.task.deleteMany({where});await prisma.organization_app_entitlement.deleteMany({where});await prisma.user.deleteMany({where});await prisma.tenant.deleteMany({where});}
    await prisma.$disconnect();
  }
});
