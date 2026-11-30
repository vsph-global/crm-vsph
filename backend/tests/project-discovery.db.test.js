import test from "node:test";
import assert from "node:assert/strict";
import {randomUUID} from "node:crypto";

test("projects HTTP discovery validates input and applies full tenant-scoped filters before paging",{skip:process.env.RUN_DB_TESTS!=="1"},async()=>{
  assert.equal(process.env.DATABASE_NAME,"crm_release_test");
  const target=new URL(process.env.DATABASE_URL);
  assert.equal(target.hostname,"127.0.0.1");assert.equal(target.pathname,"/crm_release_test");
  const {prisma}=await import("../src/lib/prisma.js");
  const {app}=await import("../src/server.js");
  const {hashPassword}=await import("../src/lib/passwords.js");
  const {signSessionToken}=await import("../src/lib/session.js");
  const stamp=randomUUID().replaceAll("-","").slice(0,16),tenants=[];
  let server;
  try{
    async function tenant(suffix){
      const row=await prisma.tenant.create({data:{tenant_name:"Project test "+suffix,tenant_code:"P"+stamp+suffix,tenant_sync_status:"TEST"}});
      tenants.push(row.tenant_id);
      await prisma.organization_app_entitlement.create({data:{tenant_fk:row.tenant_id,app_code:"CRM",entitlement_status:"ACTIVE",last_synced_at:new Date()}});
      return row;
    }
    const a=await tenant("A"),b=await tenant("B");
    const user=async(org,name,grants)=>prisma.user.create({data:{tenant_fk:org.tenant_id,user_name:name,user_email:stamp+"."+name+"@example.test",user_password:await hashPassword("TestPassword123!"),user_role:"SALES",user_module_access:grants}});
    const reader=await user(a,"reader","PROJECTS:VIEW"),denied=await user(a,"denied","CONTACTS:VIEW"),foreign=await user(b,"foreign","PROJECTS:VIEW");
    const create=(org,name,extra={})=>prisma.project.create({data:{tenant_fk:org.tenant_id,project_name:name,project_location:"Mumbai",project_type:"INBOUND",project_is_active:"ACTIVE",project_date:new Date("2026-11-30T23:59:59.999Z"),...extra}});
    const alpha=await create(a,"Atlas Alpha"),beta=await create(a,"Atlas Beta");
    const nullable=await create(a,"Unset",{project_type:null,project_is_active:null,project_date:null});
    await create(a,"Atlas Deleted",{project_deleted_at:new Date()});
    await create(a,"Atlas Inactive",{project_is_active:"INACTIVE"});
    await create(a,"Atlas Outside",{project_date:new Date("2026-12-01T00:00:00.000Z")});
    await create(a,"Atlas Other",{project_location:"Delhi"});
    await create(b,"Atlas Foreign");
    server=app.listen(0,"127.0.0.1");await new Promise((resolve,reject)=>{server.once("listening",resolve);server.once("error",reject);});
    const base="http://127.0.0.1:"+server.address().port;
    const list=async(actor,query="")=>{const r=await fetch(base+"/api/projects?"+query,{headers:{Authorization:"Bearer "+signSessionToken(actor)}});return {status:r.status,body:await r.json()};};
    const q="search=Atlas&type=INBOUND&status=ACTIVE&location=Mumbai&dateFrom=2026-11-01&dateTo=2026-11-30&sort=name_asc&limit=1";
    const first=await list(reader,q);assert.equal(first.status,200,JSON.stringify(first.body));assert.equal(first.body.pagination.totalRecords,2);assert.equal(first.body.data[0].project_id,alpha.project_id);
    assert.equal((await list(reader,q+"&page=2")).body.data[0].project_id,beta.project_id);
    const ties=await list(reader,"search=Atlas&type=INBOUND&status=ACTIVE&location=Mumbai&dateTo=2026-11-30&sort=date_asc");assert.deepEqual(ties.body.data.map(row=>row.project_id),[alpha.project_id,beta.project_id].sort());
    const legacy=await list(reader,"limit=100&tenant_fk="+b.tenant_id);assert.equal(legacy.status,200);assert.equal(legacy.body.pagination.totalRecords,6);assert.ok(legacy.body.data.every(row=>row.tenant_fk===a.tenant_id));assert.ok(legacy.body.data.every(row=>row._count));
    assert.deepEqual((await list(reader,"type=unset&status=unset")).body.data.map(row=>row.project_id),[nullable.project_id]);
    assert.equal((await list(foreign,q)).body.pagination.totalRecords,1);
    assert.equal((await list(denied)).status,403);
    for(const bad of ["sort=invalid","status=ACTIVE&status=INACTIVE","page=0","limit=1001","dateFrom=2026-02-30","dateFrom=2026-12-01&dateTo=2026-11-01"])assert.equal((await list(reader,bad)).status,400,bad);
  }finally{
    if(server)await new Promise(resolve=>server.close(resolve));
    if(tenants.length){
      const where={tenant_fk:{in:tenants}};
      await prisma.project.deleteMany({where});
      await prisma.organization_app_entitlement.deleteMany({where});await prisma.user.deleteMany({where});await prisma.tenant.deleteMany({where:{tenant_id:{in:tenants}}});
    }
    await prisma.$disconnect();
  }
});
