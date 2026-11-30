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
    const deleted=await create(a,"Atlas Deleted",{project_deleted_at:new Date()});
    await create(a,"Atlas Inactive",{project_is_active:"INACTIVE"});
    await create(a,"Atlas Outside",{project_date:new Date("2026-12-01T00:00:00.000Z")});
    await create(a,"Atlas Other",{project_location:"Delhi"});
    const foreignProject=await create(b,"Atlas Foreign");
    const full=await user(a,"full","PROJECTS:VIEW,EDIT|CONTACTS:VIEW|OPPORTUNITIES:VIEW");
    const contactsOnly=await user(a,"contacts-only","PROJECTS:VIEW|CONTACTS:VIEW");
    const opportunitiesOnly=await user(a,"opps-only","PROJECTS:VIEW|OPPORTUNITIES:VIEW");
    const contact=(org,name,extra={})=>prisma.contact.create({data:{tenant_fk:org.tenant_id,contact_code:"P"+stamp+name,contact_firstname:name,contact_project_fk:alpha.project_id,...extra}});
    await contact(a,"Live");await contact(a,"Deleted",{contact_deleted_at:new Date()});await contact(b,"Foreign");
    const opp=(org,owner,name,stage)=>prisma.opportunity.create({data:{tenant_fk:org.tenant_id,opportunity_owner_fk:owner.user_id,opportunity_project_id:alpha.project_id,opportunity_name:name,opportunity_close_date:new Date("2027-01-01"),opportunity_stage:stage}});
    await opp(a,reader,"Open","FOLLOW_UP");await opp(a,reader,"Won","CLOSED_WON");await opp(a,reader,"Unset",null);await opp(b,foreign,"Foreign","PITCH_DONE");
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
    const enriched=await list(full,"context=1&search=Atlas%20Alpha");
    assert.equal(enriched.status,200,JSON.stringify(enriched.body));
    assert.deepEqual(enriched.body.data[0].relationshipContext,{contacts:{status:"available",count:1},openOpportunities:{status:"available",count:1}});
    assert.deepEqual(enriched.body.data[0]._count,{contacts:1,opportunities:3});
    const zero=await list(full,"context=1&search=Atlas%20Beta");assert.deepEqual(zero.body.data[0].relationshipContext,{contacts:{status:"available",count:0},openOpportunities:{status:"available",count:0}});
    const restricted=await list(reader,"context=1&search=Atlas%20Alpha");assert.deepEqual(restricted.body.data[0].relationshipContext,{contacts:{status:"restricted"},openOpportunities:{status:"restricted"}});assert.deepEqual(restricted.body.data[0]._count,{});
    const partial=await list(contactsOnly,"context=1&search=Atlas%20Alpha");assert.deepEqual(partial.body.data[0]._count,{contacts:1});assert.equal(partial.body.data[0].relationshipContext.openOpportunities.status,"restricted");
    const oppOnly=await list(opportunitiesOnly,"context=1&search=Atlas%20Alpha");assert.deepEqual(oppOnly.body.data[0]._count,{opportunities:3});assert.equal(oppOnly.body.data[0].relationshipContext.contacts.status,"restricted");
    const plain=await list(full,"search=Atlas%20Alpha");assert.equal(plain.body.data[0].relationshipContext,undefined);assert.deepEqual(plain.body.data[0]._count,{contacts:1,opportunities:3});
    assert.ok(legacy.body.data.every(row=>Object.keys(row._count).length===0));
    const request=async(actor,id,method="GET")=>{const r=await fetch(base+"/api/projects/"+id,{method,headers:{Authorization:"Bearer "+signSessionToken(actor),"Content-Type":"application/json"},...(method==="PUT"?{body:JSON.stringify({project_name:"Updated"})}:{})});return {status:r.status,body:await r.json()};};
    assert.equal((await request(full,alpha.project_id)).status,200);assert.equal((await request(full,deleted.project_id)).status,404);assert.equal((await request(full,foreignProject.project_id)).status,404);
    assert.equal((await request(full,deleted.project_id,"PUT")).status,404);assert.equal((await request(full,foreignProject.project_id,"PUT")).status,404);assert.equal((await request(reader,alpha.project_id,"PUT")).status,403);
    assert.equal((await request(full,beta.project_id,"PUT")).status,200);
    assert.equal((await prisma.project.findUnique({where:{project_id:deleted.project_id}})).project_name,"Atlas Deleted");
    for(const bad of ["context=bad","context=1&context=1","sort=invalid","status=ACTIVE&status=INACTIVE","page=0","limit=1001","dateFrom=2026-02-30","dateFrom=2026-12-01&dateTo=2026-11-01"])assert.equal((await list(reader,bad)).status,400,bad);
    const writer=await user(a,"writer","PROJECTS:VIEW,DELETE");
    const remove=async(actor,ids)=>{const r=await fetch(base+"/api/projects/delete",{method:"POST",headers:{Authorization:"Bearer "+signSessionToken(actor),"Content-Type":"application/json"},body:JSON.stringify({ids})});return {status:r.status,body:await r.json()};};
    assert.equal((await remove(reader,[alpha.project_id])).status,403);
    for(const ids of [[],[{}],[null],[" "],["x".repeat(192)],Array(1001).fill("x")])assert.equal((await remove(writer,ids)).status,400);
    const deletedBefore=await prisma.project.findUnique({where:{project_id:deleted.project_id}});
    const removal=await remove(writer,[alpha.project_id,alpha.project_id,deleted.project_id,foreignProject.project_id,"missing"]);
    assert.equal(removal.status,200,JSON.stringify(removal.body));assert.equal(removal.body.deletedCount,1);
    assert.equal((await remove(writer,[alpha.project_id])).body.deletedCount,0);assert.equal((await request(full,alpha.project_id)).status,404);
    assert.equal((await prisma.project.findUnique({where:{project_id:deleted.project_id}})).project_deleted_at.getTime(),deletedBefore.project_deleted_at.getTime());assert.equal((await prisma.project.findUnique({where:{project_id:foreignProject.project_id}})).project_deleted_at,null);
  }finally{
    if(server)await new Promise(resolve=>server.close(resolve));
    if(tenants.length){
      const where={tenant_fk:{in:tenants}};
      await prisma.opportunity.deleteMany({where});await prisma.contact.deleteMany({where});
      await prisma.project.deleteMany({where});
      await prisma.organization_app_entitlement.deleteMany({where});await prisma.user.deleteMany({where});await prisma.tenant.deleteMany({where:{tenant_id:{in:tenants}}});
    }
    await prisma.$disconnect();
  }
});
