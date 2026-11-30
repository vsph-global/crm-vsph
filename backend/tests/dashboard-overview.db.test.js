import "dotenv/config";
import test from "node:test";
import assert from "node:assert/strict";
import { app } from "../src/server.js";
import { prisma } from "../src/lib/prisma.js";
import { hashPassword } from "../src/lib/passwords.js";
import { signSessionToken } from "../src/lib/session.js";

const requested=process.env.RUN_DB_TESTS==="1";
const local=["localhost","127.0.0.1","::1"].includes(process.env.DATABASE_HOST);
const isolated=/^(?:crm_dashboard_test(?:_[a-z0-9]+)?|crm_release_test)$/i.test(process.env.DATABASE_NAME||"");
process.env.AUTH_TOKEN_SECRET||="dashboard-overview-local-test-secret-32";
test("authenticated overview uses actual MySQL rows, enforces tenant and VIEW scope, persists target",{skip:!requested},async()=>{
  assert.ok(local&&isolated,"Refusing DB test: use loopback and an isolated crm_dashboard_test or crm_release_test database.");
  const stamp=Date.now(),tenants=[];
  let server;
  try{
    const createTenant=async suffix=>{
      const tenant=await prisma.tenant.create({data:{tenant_name:"Dashboard "+suffix,tenant_code:("DOV"+stamp+suffix).slice(0,20),tenant_status:"ACTIVE"}});
      tenants.push(tenant.tenant_id);
      await prisma.organization_app_entitlement.create({data:{tenant_fk:tenant.tenant_id,app_code:"CRM",entitlement_status:"ACTIVE",effective_start:new Date(Date.now()-86400000)}});
      return tenant.tenant_id;
    };
    const a=await createTenant("A"),b=await createTenant("B"),password=await hashPassword("Password123!");
    const createUser=(tenant,suffix,role="SALES",grants=null)=>prisma.user.create({data:{tenant_fk:tenant,user_name:suffix,user_email:"overview."+stamp+"."+suffix+"@example.test",user_password:password,user_role:role,user_module_access:grants}});
    const employee=await createUser(a,"Employee"),teammate=await createUser(a,"Teammate"),admin=await createUser(a,"Admin","ADMIN"),foreign=await createUser(b,"Foreign"),restricted=await createUser(a,"Restricted","SALES","TASKS:EDIT");
    const now=new Date(),future=new Date(now.getTime()+86400000);
    for(const user of [employee,teammate,foreign])await prisma.call.create({data:{tenant_fk:user.tenant_fk,call_user_fk:user.user_id,call_subject:"Test call",call_created_at:now}});
    await prisma.call.create({data:{tenant_fk:a,call_user_fk:employee.user_id,call_created_at:now,call_deleted_at:now}});
    await prisma.opportunity.create({data:{tenant_fk:a,opportunity_owner_fk:employee.user_id,opportunity_name:"Open opportunity",opportunity_stage:"PITCH_DONE",opportunity_pitched_at:now,opportunity_close_date:future,opportunity_created_at:now}});
    await prisma.opportunity.create({data:{tenant_fk:a,opportunity_owner_fk:employee.user_id,opportunity_name:"Closed opportunity",opportunity_stage:"CLOSED_WON",opportunity_close_date:future,opportunity_created_at:now}});
    const task=await prisma.task.create({data:{tenant_fk:a,task_user_fk:employee.user_id,task_subject:"Test task",task_due_date:now,task_status:"TODO"}});
    server=app.listen(0);
    await new Promise(resolve=>server.listening?resolve():server.once("listening",resolve));
    const base="http://127.0.0.1:"+server.address().port;
    const req=(path,user,method="GET",body)=>fetch(base+path,{method,headers:{...(user?{Authorization:"Bearer "+signSessionToken(user)}:{}),"Content-Type":"application/json"},...(body===undefined?{}:{body:JSON.stringify(body)})});
    const overview=async user=>{const r=await req("/api/dashboard/overview?tenant_fk="+b,user);assert.equal(r.status,200);return (await r.json()).data;};
    assert.equal((await req("/api/dashboard/overview",null)).status,401);
    const own=await overview(employee),team=await overview(admin),denied=await overview(restricted);
    assert.equal(own.daily.reduce((sum,row)=>sum+row.calls,0),1);
    assert.equal(team.daily.reduce((sum,row)=>sum+row.calls,0),2);
    assert.equal(own.daily.reduce((sum,row)=>sum+row.pitches,0),1);
    assert.equal(own.daily.reduce((sum,row)=>sum+row.created,0),2);
    assert.equal(own.pipeline.reduce((sum,row)=>sum+row.count,0),1);
    assert.equal(own.tasks.some(row=>row.id===task.task_id),true);
    assert.equal(denied.tasks,null);assert.ok(denied.daily.every(row=>row.calls===null&&row.completed===null));
    assert.equal((await req("/api/dashboard/target",restricted,"PUT",{target:20})).status,403);
    assert.equal((await req("/api/dashboard/target",employee,"PUT",{target:"20"})).status,400);
    assert.equal((await req("/api/dashboard/target",employee,"PUT",{target:20,user_fk:teammate.user_id})).status,200);
    assert.equal((await overview(employee)).target,20);
    assert.equal((await overview(teammate)).target,null);
    assert.equal((await req("/api/tasks/"+task.task_id,foreign,"PATCH",{task_status:"COMPLETED",task_progress:100})).status,404);
    assert.equal((await req("/api/tasks/"+task.task_id,employee,"PATCH",{task_status:"COMPLETED",task_progress:100})).status,200);
    assert.equal((await overview(employee)).daily.reduce((sum,row)=>sum+row.completed,0),1);
    assert.equal((await req("/api/tasks/"+task.task_id,employee,"PATCH",{task_status:"IN_PROGRESS",task_progress:99})).status,200);
    assert.equal((await overview(employee)).daily.reduce((sum,row)=>sum+row.completed,0),0);
    assert.equal((await req("/api/dashboard/target",employee,"PUT",{target:null})).status,200);
    assert.equal((await overview(employee)).target,null);
  }finally{
    if(server)await new Promise(resolve=>{server.close(resolve);server.closeAllConnections?.();});
    for(const tenant_fk of tenants){
      await prisma.dashboard_preference.deleteMany({where:{tenant_fk}});
      await prisma.task_update.deleteMany({where:{tenant_fk}});
      await prisma.task.deleteMany({where:{tenant_fk}});
      await prisma.call.deleteMany({where:{tenant_fk}});
      await prisma.opportunity.deleteMany({where:{tenant_fk}});
      await prisma.user.deleteMany({where:{tenant_fk}});
      await prisma.organization_app_entitlement.deleteMany({where:{tenant_fk}});
      await prisma.tenant.delete({where:{tenant_id:tenant_fk}});
    }
    await prisma.$disconnect();
  }
});
