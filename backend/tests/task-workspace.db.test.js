import test from "node:test";
import assert from "node:assert/strict";
import {randomUUID} from "node:crypto";
import {once} from "node:events";
test("workspace HTTP scopes counts and task writes to tenant, role and grants",{skip:process.env.RUN_DB_TESTS!=="1",timeout:120000},async()=>{
  assert.equal(process.env.DATABASE_NAME,"crm_release_test");
  const url=new URL(process.env.DATABASE_URL);assert.equal(url.hostname,"127.0.0.1");assert.equal(url.pathname,"/crm_release_test");
  const checkpoint=message=>console.log("[task-workspace] "+message);
  checkpoint("isolated database guard passed; importing dependencies");
  const {prisma}=await import("../src/lib/prisma.js");
  const {app}=await import("../src/server.js");
  const {hashPassword}=await import("../src/lib/passwords.js");
  const {signSessionToken}=await import("../src/lib/session.js");
  const stamp=randomUUID().replaceAll("-","").slice(0,16),tenants=[];let server;
  try{
    checkpoint("connecting to isolated database");
    await prisma.$connect();
    checkpoint("connected; creating tenant fixtures");
    async function tenant(suffix){
      const org=await prisma.tenant.create({data:{tenant_name:"Task test "+suffix,tenant_code:"T"+stamp+suffix,tenant_sync_status:"TEST"}});
      tenants.push(org.tenant_id);
      await prisma.organization_app_entitlement.create({data:{tenant_fk:org.tenant_id,app_code:"CRM",entitlement_status:"ACTIVE",last_synced_at:new Date()}});
      return org;
    }
    const a=await tenant("A"),b=await tenant("B");
    checkpoint("tenants and entitlements created; creating users");
    const user=(org,name,role,grants)=>prisma.user.create({data:{tenant_fk:org.tenant_id,user_name:name,user_email:stamp+"."+name+"@example.test",user_password:password,user_role:role,user_module_access:grants}});
    const password=await hashPassword("TestPassword123!");
    const manager=await user(a,"manager","ADMIN",null),employee=await user(a,"employee","SALES","TASKS:VIEW,CREATE,EDIT"),peer=await user(a,"peer","SALES","TASKS:VIEW"),foreign=await user(b,"foreign","SALES","TASKS:VIEW"),denied=await user(a,"denied","SALES","CONTACTS:VIEW");
    checkpoint("users created; creating task fixtures");
    const now=new Date(),start=new Date(now),end=new Date(now);start.setUTCHours(0,0,0,0);end.setUTCHours(24,0,0,0);
    const make=(org,actor,name,extra={})=>prisma.task.create({data:{tenant_fk:org.tenant_id,task_user_fk:actor.user_id,task_subject:name,task_due_date:null,task_status:"TODO",...extra}});
    const own=await make(a,employee,"Own overdue",{task_priority:"HIGH",task_due_date:new Date(now.getTime()-60000)});
    const blocked=await make(a,employee,"Own blocked",{task_status:"BLOCKED"});
    const done=await make(a,employee,"Own done",{task_status:"COMPLETED",task_completed_at:now});
    const other=await make(a,peer,"Peer task");
    const outside=await make(b,foreign,"Outside");
    await make(a,employee,"Deleted",{task_deleted_at:now});
    checkpoint("task fixtures created; starting HTTP server");
    server=app.listen(0,"127.0.0.1");
    await once(server,"listening");
    checkpoint("HTTP server listening");
    const base="http://127.0.0.1:"+server.address().port;
    let requestNumber=0;
    async function request(actor,path,method="GET",body){
      const number=++requestNumber;
      const route=path.split("?")[0]==="/api/tasks"?"/api/tasks":"/api/tasks/:id";
      checkpoint(`request ${number}: ${method} ${route}`);
      const r=await fetch(base+path,{method,signal:AbortSignal.timeout(20000),headers:{Authorization:"Bearer "+signSessionToken(actor),"Content-Type":"application/json",Connection:"close"},...(body?{body:JSON.stringify(body)}:{})});
      const result={status:r.status,body:await r.json()};
      checkpoint(`request ${number}: HTTP ${result.status}`);
      return result;
    }
    const query="/api/tasks?"+new URLSearchParams({workspace:"1",day_start:start.toISOString(),day_end:end.toISOString(),limit:"1"});
    const personal=await request(employee,query+"&assigned_to="+peer.user_id+"&tenant_fk="+b.tenant_id);
    assert.equal(personal.status,200,JSON.stringify(personal.body));assert.equal(personal.body.pagination.totalRecords,3);
    assert.equal(personal.body.data.length,1);assert.equal(personal.body.summary.active,2);assert.equal(personal.body.summary.overdue,1);assert.equal(personal.body.summary.completedToday,1);
    const team=await request(manager,query);assert.equal(team.status,200);assert.equal(team.body.pagination.totalRecords,4);
    // Board lanes use the same scope and bounded query, not a loaded list page.
    const lane1=await request(manager,query+"&status=TODO");assert.equal(lane1.status,200);assert.equal(lane1.body.pagination.totalRecords,2);assert.equal(lane1.body.data.length,1);
    const lane2=await request(manager,query+"&status=TODO&page=2");assert.equal(lane2.status,200);assert.equal(lane2.body.pagination.totalRecords,2);assert.notEqual(lane1.body.data[0].task_id,lane2.body.data[0].task_id);
    const employeeLane=await request(employee,query+"&status=TODO&assigned_to="+peer.user_id);assert.equal(employeeLane.status,200);assert.equal(employeeLane.body.pagination.totalRecords,1);assert.equal(employeeLane.body.data[0].task_id,own.task_id);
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
    checkpoint("verifying persisted completion and activity history");
    const updated=await prisma.task.findUnique({where:{task_id:own.task_id},include:{task_updates:true}});assert.equal(updated.task_progress,100);assert.equal(updated.task_status,"COMPLETED");assert.equal(updated.task_updates.length,1);
    assert.equal((await request(employee,"/api/tasks/"+done.task_id,"DELETE")).status,403);
    assert.equal((await request(manager,"/api/tasks?limit=100")).body.pagination.totalRecords,6);
    checkpoint("testing manager templates and measured quantities");
    const catalog="/api/tasks/templates",spec={name:"Outreach custom",subject:"Contact prospects",category:"Outreach",priority:"HIGH",due_days:2,target:20,unit:"messages"};
    const list=await request(employee,catalog);assert.equal(list.status,200);assert.ok(list.body.starters.some(t=>t.target===10));assert.ok(list.body.starters.some(t=>t.target===20));
    assert.equal((await request(employee,catalog,"POST",spec)).status,403);
    assert.equal((await request(manager,catalog,"POST",{...spec,target:0})).status,400);
    assert.equal((await request(manager,catalog,"POST",{...spec,unit:""})).status,400);
    const made=await request(manager,catalog,"POST",spec);assert.equal(made.status,201,JSON.stringify(made.body));
    const key=made.body.data.template_id,route=catalog+"/"+key;
    assert.equal((await request(employee,route,"PATCH",{target:99})).status,403);
    assert.equal((await request(employee,route,"PATCH",{active:false})).status,403);
    const foreignManager=await user(b,"foreign-manager","ADMIN",null);
    assert.equal((await request(foreignManager,route,"PATCH",{active:false})).status,404);
    assert.equal((await request(foreignManager,"/api/tasks","POST",{template_id:key,task_user_fk:foreign.user_id})).status,404);
    const measured=await request(employee,"/api/tasks","POST",{template_id:key,task_subject:"Ignored override",task_progress:100,task_status:"COMPLETED"});assert.equal(measured.status,201,JSON.stringify(measured.body));
    assert.equal(measured.body.task_subject,spec.subject);assert.equal(measured.body.task_user_fk,employee.user_id);assert.equal(measured.body.task_target,20);assert.equal(measured.body.task_quantity,0);assert.equal(measured.body.task_status,"TODO");assert.equal(measured.body.task_progress,0);
    const measuredPath="/api/tasks/"+measured.body.task_id;
    assert.equal((await request(employee,measuredPath,"PATCH",{task_status:"COMPLETED",task_progress:100})).status,400);
    assert.equal((await request(employee,measuredPath,"PATCH",{task_quantity:-1,task_revision:0})).status,400);
    assert.equal((await request(employee,measuredPath,"PATCH",{task_quantity:3.5,task_revision:0})).status,400);
    assert.equal((await request(employee,measuredPath,"PATCH",{task_quantity:12})).status,409);
    const q1=await request(employee,measuredPath,"PATCH",{task_quantity:12,task_revision:0,note:"First twelve"});assert.equal(q1.status,200,JSON.stringify(q1.body));assert.equal(q1.body.data.task_progress,60);assert.equal(q1.body.data.task_status,"TODO");
    const q2=await Promise.all([request(employee,measuredPath,"PATCH",{task_quantity:25,task_revision:1}),request(employee,measuredPath,"PATCH",{task_quantity:26,task_revision:1})]);
    assert.deepEqual(q2.map(r=>r.status).sort(),[200,409]);
    const actual=(await request(employee,measuredPath)).body.data;assert.equal(actual.task_progress,100);assert.equal(actual.task_status,"TODO");assert.ok(actual.task_quantity>=25);
    const complete=await request(employee,measuredPath,"PATCH",{task_status:"COMPLETED"});assert.equal(complete.status,200);
    assert.equal((await request(employee,measuredPath,"PATCH",{task_quantity:1,task_revision:complete.body.data.task_revision})).status,400);
    const correction=await request(employee,measuredPath,"PATCH",{task_status:"IN_PROGRESS",task_quantity:1,task_revision:complete.body.data.task_revision});assert.equal(correction.status,200);assert.equal(correction.body.data.task_progress,5);
    assert.ok(correction.body.data.task_updates.some(u=>u.previous_quantity>=25&&u.new_quantity===1));
    assert.equal((await request(manager,route,"PATCH",{target:30,subject:"Changed default"})).status,200);
    const assignedTemplate=await request(manager,"/api/tasks","POST",{template_id:key,task_user_fk:peer.user_id});assert.equal(assignedTemplate.status,201);assert.equal(assignedTemplate.body.task_target,30);
    const snapshot=(await request(employee,measuredPath)).body.data;assert.equal(snapshot.task_target,20);assert.equal(snapshot.task_subject,spec.subject);
    assert.equal((await request(manager,route,"PATCH",{active:false})).status,200);
    assert.equal((await request(employee,"/api/tasks","POST",{template_id:key})).status,404);
    assert.ok(!(await request(employee,catalog)).body.data.some(t=>t.template_id===key));
    assert.ok((await request(manager,catalog)).body.data.some(t=>t.template_id===key&&!t.active));
    const ordinaryTemplate=await request(manager,catalog,"POST",{name:"Meeting",subject:"Prepare meeting",target:null,unit:null});assert.equal(ordinaryTemplate.status,201);
    const ordinary=await request(employee,"/api/tasks","POST",{template_id:ordinaryTemplate.body.data.template_id});assert.equal(ordinary.status,201);assert.equal(ordinary.body.task_target,null);
    assert.equal((await request(employee,"/api/tasks/"+ordinary.body.task_id,"PATCH",{task_progress:50})).status,200);
    const oldTask=await prisma.task.findUnique({where:{task_id:own.task_id}});assert.equal(oldTask.task_target,null);assert.equal(oldTask.task_quantity,null);assert.equal(oldTask.task_progress,100);
    checkpoint("testing team workload and guarded bulk operations");
    const workloadUrl=(overrides={})=>"/api/tasks/workload?"+new URLSearchParams({day_start:start.toISOString(),day_end:end.toISOString(),limit:"1",...overrides});
    const workload=workloadUrl();
    assert.equal((await request(employee,workload)).status,403);
    assert.equal((await request(denied,workload)).status,403);
    assert.equal((await request(manager,workloadUrl({limit:"51"}))).status,400);
    // Duplicate pagination keys must still be rejected, independently of the upper bound.
    assert.equal((await request(manager,workload+"&limit=50")).status,400);
    const firstPage=await request(manager,workload);assert.equal(firstPage.status,200,JSON.stringify(firstPage.body));assert.equal(firstPage.body.data.length,1);assert.equal(firstPage.body.pagination.totalRecords,5);
    const secondPage=await request(manager,workloadUrl({page:"2"}));assert.equal(secondPage.status,200);assert.notEqual(firstPage.body.data[0].user_id,secondPage.body.data[0].user_id);
    const teamCounts=await request(manager,workloadUrl({limit:"50"}));assert.equal(teamCounts.status,200,JSON.stringify(teamCounts.body));
    const employeeCounts=teamCounts.body.data.find(u=>u.user_id===employee.user_id).counts;
    const employeeRows=await prisma.task.findMany({where:{tenant_fk:a.tenant_id,task_user_fk:employee.user_id,task_deleted_at:null}});
    assert.equal(employeeCounts.total,employeeRows.length);assert.equal(employeeCounts.active,employeeRows.filter(t=>t.task_status!=="COMPLETED").length);
    for(const status of ["TODO","IN_PROGRESS","BLOCKED","COMPLETED"])assert.equal(employeeCounts[status],employeeRows.filter(t=>t.task_status===status).length);
    assert.equal(teamCounts.body.data.find(u=>u.user_id===inactive.user_id).counts.total,0);
    assert.equal(teamCounts.body.data.find(u=>u.user_id===inactive.user_id).user_status,false);
    assert.ok(!teamCounts.body.data.some(u=>u.user_id===foreign.user_id));
    const otherTenant=await request(foreignManager,workloadUrl({limit:"50"}));assert.equal(otherTenant.status,200,JSON.stringify(otherTenant.body));assert.ok(!otherTenant.body.data.some(u=>u.user_id===employee.user_id));
    const unassigned=await make(a,employee,"Unassigned",{task_user_fk:null});
    const unassignedCount=await request(manager,workload);assert.equal(unassignedCount.body.summary.unassigned,1);
    const unassignedList=await request(manager,query+"&assigned_to=__unassigned__");assert.equal(unassignedList.status,200);assert.equal(unassignedList.body.pagination.totalRecords,1);assert.equal(unassignedList.body.data[0].task_id,unassigned.task_id);
    const noEscalation=await request(employee,query+"&assigned_to=__unassigned__");assert.ok(noEscalation.body.data.every(t=>t.task_user_fk===employee.user_id));
    const protectedTask=await make(a,manager,"Protected manager task");
    const protectedPath="/api/tasks/"+protectedTask.task_id;
    assert.equal((await request(manager,protectedPath,"PATCH",{task_user_fk:employee.user_id})).status,403);
    assert.equal((await request(manager,protectedPath,"DELETE")).status,403);
    const peerPath="/api/tasks/"+other.task_id;
    const revisionBefore=(await request(manager,peerPath)).body.data.task_revision;
    const reassigned=await request(manager,peerPath,"PATCH",{task_user_fk:employee.user_id,task_revision:revisionBefore,note:"Bulk reassignment"});assert.equal(reassigned.status,200);assert.equal(reassigned.body.data.task_user_fk,employee.user_id);
    assert.equal((await request(manager,peerPath,"PATCH",{task_priority:"HIGH",task_revision:revisionBefore})).status,409);
    assert.equal((await request(manager,peerPath,"DELETE",{task_revision:revisionBefore})).status,409);
    assert.equal((await request(manager,peerPath,"PATCH",{task_user_fk:foreign.user_id})).status,400);
    assert.equal((await request(manager,peerPath,"PATCH",{task_user_fk:inactive.user_id})).status,400);
    assert.ok(reassigned.body.data.task_updates.some(u=>u.note==="Bulk reassignment"));
    const safeDelete=await request(manager,peerPath,"DELETE",{task_revision:reassigned.body.data.task_revision});assert.equal(safeDelete.status,200);
    assert.equal((await request(manager,peerPath)).status,404);
    checkpoint("all HTTP and persistence assertions passed");
  }finally{
    // Close listening socket first, then terminate any outstanding test connection.
    try{
      if(server?.listening){
        checkpoint("closing HTTP server");
        await new Promise((resolve,reject)=>{
          server.close(error=>error?reject(error):resolve());
          server.closeAllConnections();
        });
        checkpoint("HTTP server closed");
      }
    }finally{
      try{
        if(tenants.length){
          const where={tenant_fk:{in:tenants}};
          checkpoint("removing task updates");await prisma.task_update.deleteMany({where});
          checkpoint("removing tasks");await prisma.task.deleteMany({where});
          checkpoint("removing templates");await prisma.task_template.deleteMany({where});
          checkpoint("removing entitlements");await prisma.organization_app_entitlement.deleteMany({where});
          checkpoint("removing users");await prisma.user.deleteMany({where});
          checkpoint("removing tenants");await prisma.tenant.deleteMany({where:{tenant_id:{in:tenants}}});
        }
      }finally{
        checkpoint("disconnecting Prisma");await prisma.$disconnect();
        checkpoint("Prisma disconnected; cleanup finished");
      }
    }
  }
});
